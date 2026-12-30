import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { InventoryService } from '../../../core/services/inventory.service';
import { DispatchHistory } from './dispatch-history';

it('shows dispatch details even for a deleted inventory item', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: InventoryService, useValue: { dispatchHistory: () => of([{
        id: 'dispatch-1', inventoryItemId: null, itemName: 'Monitor', sku: 'MON-00001',
        office: 'Main office', quantity: 3, createdAt: '2026-01-01T10:00:00Z',
      }]) } },
    ],
  });
  const fixture = TestBed.createComponent(DispatchHistory);
  await fixture.whenStable();
  const text = (fixture.nativeElement as HTMLElement).textContent!;
  expect(text).toContain('Monitor');
  expect(text).toContain('MON-00001');
  expect(text).toContain('Main office');
  expect(text).toContain('3');
});
