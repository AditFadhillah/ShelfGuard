import { HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { INVENTORY_SEED, TEAM_SEED } from '../data/mock-data';
import { getStockStatus, InventoryItem, NewInventoryItem, OfficeDispatch, StockFilter } from '../models/inventory.model';
import { Office } from '../models/office.model';

const ok = (body: unknown, status = 200) => new HttpResponse({ status, body });

// Stands in for a real server: owns the data and applies the same rules an API would.
@Injectable({ providedIn: 'root' })
export class MockBackend {
  private items = structuredClone(INVENTORY_SEED) as InventoryItem[];
  private nextId = this.items.length + 1;
  private dispatches: OfficeDispatch[] = [];
  private nextDispatchId = 1;
  private offices: Office[] = [
    { id: 'default-lyngby', name: 'Lyngby' },
    { id: 'default-naestved', name: 'Næstved' },
    { id: 'default-amager', name: 'Amager' },
  ];
  private nextOfficeId = 1;

  handle(req: HttpRequest<unknown>): HttpResponse<unknown> {
    const [resource, id, action] = req.url.replace(/^\/api\//, '').split('/');

    if (resource === 'team' && req.method === 'GET') {
      return ok([...TEAM_SEED]);
    }
    if (resource === 'offices' && req.method === 'GET') {
      return ok([...this.offices].sort((a, b) => a.name.localeCompare(b.name)));
    }
    if (resource === 'offices' && req.method === 'POST') {
      const { name } = req.body as { name?: unknown };
      const normalized = typeof name === 'string' ? name.trim().normalize('NFC') : '';
      if (!normalized || normalized.length > 255) throw this.fail(req, 400, 'Invalid office name');
      if (this.offices.some((office) => office.name.toLowerCase() === normalized.toLowerCase())) {
        throw this.fail(req, 409, 'Office already exists');
      }
      const office = { id: `office-${this.nextOfficeId++}`, name: normalized };
      this.offices = [...this.offices, office];
      return ok(office, 201);
    }
    if (resource === 'dispatches' && req.method === 'GET') {
      return ok(this.dispatches.map((dispatch) => this.advanceDispatch(dispatch)));
    }
    if (resource === 'inventory') {
      return this.inventoryRoute(req, id, action);
    }
    throw this.fail(req, 404, 'Not found');
  }

  private inventoryRoute(req: HttpRequest<unknown>, id?: string, action?: string): HttpResponse<unknown> {
    const { method } = req;

    if (!id && method === 'GET') {
      return ok(this.search(req.params.get('q') ?? '', (req.params.get('status') ?? 'All') as StockFilter));
    }
    if (!id && method === 'POST') {
      return this.create(req);
    }
    if (id === 'sku-exists' && method === 'GET') {
      const sku = (req.params.get('sku') ?? '').trim().toLowerCase();
      return ok({ exists: this.items.some((i) => i.sku.toLowerCase() === sku) });
    }

    const item = id ? this.items.find((i) => i.id === id) : undefined;
    if (id && !item) {
      throw this.fail(req, 404, `Item ${id} not found`);
    }
    if (item && !action && method === 'GET') {
      return ok({ ...item });
    }
    if (item && !action && method === 'PUT') {
      const { storageLocation } = req.body as { storageLocation: string };
      if (typeof storageLocation !== 'string' || !storageLocation.trim() || storageLocation.length > 255) {
        throw this.fail(req, 400, 'Invalid storage location');
      }
      const updated = { ...item, storageLocation: storageLocation.trim() };
      this.items = this.items.map((i) => (i.id === item.id ? updated : i));
      return ok(updated);
    }
    if (item && !action && method === 'DELETE') {
      if (req.headers.get('X-User-Role') !== 'Admin') {
        throw this.fail(req, 403, 'Only Admins can delete items');
      }
      this.items = this.items.filter((i) => i.id !== item.id);
      this.dispatches = this.dispatches.map((dispatch) =>
        dispatch.inventoryItemId === item.id ? { ...dispatch, inventoryItemId: null } : dispatch,
      );
      return ok(null, 204);
    }
    if (item && action === 'receive' && method === 'POST') {
      return this.receive(req, item);
    }
    if (item && action === 'dispatch' && method === 'POST') {
      return this.dispatch(req, item);
    }
    throw this.fail(req, 405, 'Method not allowed');
  }

  private search(query: string, status: StockFilter): InventoryItem[] {
    const q = query.trim().toLowerCase();
    return this.items.filter(
      (item) =>
        (status === 'All' || getStockStatus(item.stock) === status) &&
        (!q || item.name.toLowerCase().includes(q) || item.sku.toLowerCase().includes(q)),
    );
  }

  private create(req: HttpRequest<unknown>): HttpResponse<unknown> {
    const input = req.body as NewInventoryItem;
    if (this.items.some((i) => i.sku.toLowerCase() === input.sku.toLowerCase())) {
      throw this.fail(req, 409, 'SKU already exists');
    }
    const item: InventoryItem = { ...input, id: `itm-${String(this.nextId++).padStart(3, '0')}` };
    this.items = [...this.items, item];
    return ok(item, 201);
  }

  private receive(req: HttpRequest<unknown>, item: InventoryItem): HttpResponse<unknown> {
    const { quantity } = req.body as { quantity: number };
    if (!Number.isInteger(quantity) || quantity < 1) {
      throw this.fail(req, 400, 'Quantity must be a whole number of at least 1');
    }
    const updated = { ...item, stock: item.stock + quantity };
    this.items = this.items.map((i) => (i.id === item.id ? updated : i));
    return ok(updated);
  }

  private dispatch(req: HttpRequest<unknown>, item: InventoryItem): HttpResponse<unknown> {
    const { quantity, officeId } = req.body as { quantity: number; officeId: string };
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 2147483647 ||
        typeof officeId !== 'string' || !officeId.trim()) {
      throw this.fail(req, 400, 'Select a valid quantity and office');
    }
    const office = this.offices.find((candidate) => candidate.id === officeId);
    if (!office) throw this.fail(req, 400, 'Office not found');
    if (quantity > item.stock) throw this.fail(req, 409, 'Not enough stock available');
    const updated = { ...item, stock: item.stock - quantity };
    this.items = this.items.map((i) => (i.id === item.id ? updated : i));
    const id = `dispatch-${this.nextDispatchId++}`;
    const now = new Date().toISOString();
    this.dispatches.unshift({
      id,
      inventoryItemId: item.id,
      itemName: item.name,
      sku: item.sku,
      office: office.name,
      quantity,
      createdAt: now,
      status: 'Packaged',
      events: [{ id: `${id}-packaged`, status: 'Packaged', createdAt: now }],
    });
    return ok(updated);
  }

  private advanceDispatch(dispatch: OfficeDispatch): OfficeDispatch {
    const events = [...dispatch.events];
    const last = events[events.length - 1];
    const next = last?.status === 'Packaged' ? 'Delivering' : last?.status === 'Delivering' ? 'Received' : null;
    if (!next || Date.now() - new Date(last.createdAt).getTime() < 60_000) return dispatch;
    const updated: OfficeDispatch = {
      ...dispatch,
      status: next,
      events: [...events, { id: `${dispatch.id}-${next}`, status: next, createdAt: new Date().toISOString() }],
    };
    this.dispatches = this.dispatches.map((item) => item.id === dispatch.id ? updated : item);
    return updated;
  }

  private fail(req: HttpRequest<unknown>, status: number, message: string): HttpErrorResponse {
    return new HttpErrorResponse({ status, statusText: message, url: req.url, error: { message } });
  }
}
