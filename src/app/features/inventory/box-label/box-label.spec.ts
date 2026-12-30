import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { INVENTORY_SEED } from '../../../core/data/mock-data';
import { InventoryService } from '../../../core/services/inventory.service';
import { BoxLabel } from './box-label';

describe('BoxLabel', () => {
  const item = { ...INVENTORY_SEED[0], storageLocation: 'Shelf A-1' };
  const getById = vi.fn();

  beforeEach(() => {
    getById.mockReset();
    getById.mockReturnValue(of(item));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: InventoryService, useValue: { getById } }],
    });
  });

  async function setup() {
    const fixture = TestBed.createComponent(BoxLabel);
    fixture.componentRef.setInput('id', item.id);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const quantity = el.querySelector<HTMLInputElement>('input')!;
    const print = el.querySelector<HTMLButtonElement>('button')!;
    const setQuantity = async (value: string) => {
      quantity.value = value;
      quantity.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { fixture, el, print, setQuantity };
  }

  it('prints one label by default without showing or requiring a storage location', async () => {
    const { el, print } = await setup();
    const label = el.querySelector('.label')!;
    expect(el.querySelectorAll('.label')).toHaveLength(1);
    expect(label.textContent).toContain(item.name);
    expect(label.textContent).toContain(item.sku);
    expect(label.textContent).toContain('Print date:');
    expect(el.textContent).not.toContain('Shelf A-1');
    expect(el.textContent).not.toContain('Storage location');
    expect(label.querySelectorAll('svg rect').length).toBeGreaterThan(10);
    expect(print.disabled).toBe(false);
  });

  it('renders the requested number of identical barcodes and prints them together', async () => {
    const { el, print, setQuantity } = await setup();
    const printWindow = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    try {
      await setQuantity('3');
      const labels = el.querySelectorAll('.label');
      expect(labels).toHaveLength(3);
      const barcodes = Array.from(labels, (label) => label.querySelector('svg')!.innerHTML);
      expect(barcodes[0]).toContain('<rect');
      expect(barcodes.every((barcode) => barcode === barcodes[0])).toBe(true);
      expect(Array.from(labels).every((label) => label.textContent?.includes(item.sku))).toBe(true);
      print.click();
      expect(printWindow).toHaveBeenCalledOnce();
    } finally {
      printWindow.mockRestore();
    }
  });

  it('allows up to ten labels and blocks empty, fractional, and out-of-range quantities', async () => {
    const { el, print, setQuantity } = await setup();
    await setQuantity('10');
    expect(el.querySelectorAll('.label')).toHaveLength(10);
    expect(print.disabled).toBe(false);

    for (const invalid of ['', '0', '1.5', '11']) {
      await setQuantity(invalid);
      expect(el.querySelectorAll('.label')).toHaveLength(0);
      expect(print.disabled).toBe(true);
    }
  });

  it('does not allow printing when the SKU cannot be encoded', async () => {
    getById.mockReturnValue(of({ ...item, sku: '\u{1F512}' }));
    const { el, print } = await setup();
    expect(el.textContent).toContain('Cannot generate a barcode for this SKU.');
    expect(print.disabled).toBe(true);
  });

  it('updates the date on every label when printing begins', async () => {
    const { el, setQuantity } = await setup();
    await setQuantity('2');
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(2024, 0, 15, 12));
      window.dispatchEvent(new Event('beforeprint'));
      expect(Array.from(el.querySelectorAll('.label')).every(
        (label) => label.textContent?.includes('Jan 15, 2024'),
      )).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
