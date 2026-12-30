import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { INVENTORY_SEED } from '../../../core/data/mock-data';
import { InventoryService } from '../../../core/services/inventory.service';
import { BoxLabel } from './box-label';

describe('BoxLabel', () => {
  const item = { ...INVENTORY_SEED[0], storageLocation: null };
  const updateLocation = vi.fn();

  beforeEach(() => {
    updateLocation.mockReset();
    updateLocation.mockImplementation((_id: string, storageLocation: string) => of({ ...item, storageLocation }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: InventoryService, useValue: { getById: () => of(item), updateLocation } },
      ],
    });
  });

  it('renders the selected SKU barcode and requires a saved location before printing', async () => {
    const fixture = TestBed.createComponent(BoxLabel);
    fixture.componentRef.setInput('id', item.id);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain(item.name);
    expect(el.textContent).toContain(item.sku);
    expect(el.querySelectorAll('svg rect').length).toBeGreaterThan(10);
    const print = Array.from(el.querySelectorAll('button')).find((button) => button.textContent?.includes('Print label'))!;
    expect(print.disabled).toBe(true);

    const location = el.querySelector('input')!;
    location.value = 'Shelf A-1';
    location.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(updateLocation).toHaveBeenCalledWith(item.id, 'Shelf A-1');
    expect(el.querySelector('.label')?.textContent).toContain('Shelf A-1');
    expect(print.disabled).toBe(false);
  });

  it('keeps printing disabled when saving the location fails', async () => {
    updateLocation.mockReturnValue(throwError(() => new Error('unavailable')));
    const fixture = TestBed.createComponent(BoxLabel);
    fixture.componentRef.setInput('id', item.id);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const location = el.querySelector('input')!;
    location.value = 'Shelf A-1';
    location.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    expect(updateLocation).toHaveBeenCalledWith(item.id, 'Shelf A-1');
    const print = Array.from(el.querySelectorAll('button')).find((button) => button.textContent?.includes('Print label'))!;
    expect(print.disabled).toBe(true);
    expect(el.querySelector('.label')?.textContent).toContain('Not set');
  });

  it('explains connection failures when a location cannot be saved', async () => {
    updateLocation.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 0 })));
    const snackBar = vi.spyOn(TestBed.inject(MatSnackBar), 'open');
    const fixture = TestBed.createComponent(BoxLabel);
    fixture.componentRef.setInput('id', item.id);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const location = el.querySelector('input')!;
    location.value = 'Shelf A-1';
    location.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(snackBar).toHaveBeenCalledWith(
      'Cannot contact the backend. Check the connection and restart the server.',
      'Dismiss',
      { duration: 5000 },
    );
  });
});
