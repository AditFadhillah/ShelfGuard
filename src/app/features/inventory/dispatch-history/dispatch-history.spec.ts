import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { InventoryService } from '../../../core/services/inventory.service';
import { DispatchHistory } from './dispatch-history';

it('shows dispatch details even for a deleted inventory item', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      { provide: InventoryService, useValue: { dispatchHistory: () => of([{
        id: 'dispatch-1', inventoryItemId: null, itemName: 'Monitor', sku: 'MON-00001',
        office: 'Main office', quantity: 3, createdAt: '2026-01-01T10:00:00Z',
        status: 'Delivering', events: [
          { id: 'event-1', status: 'Packaged', createdAt: '2026-01-01T10:00:00Z' },
          { id: 'event-2', status: 'Delivering', createdAt: '2026-01-01T10:01:00Z' },
        ],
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
  expect(text).toContain('Packaged');
  expect(text).toContain('Delivering');
  expect(text).toContain('simulated');
});

it('refreshes simulated history and recovers after a failed request', async () => {
    vi.useFakeTimers();
    try {
      const history = vi.fn()
        .mockReturnValueOnce(throwError(() => new Error('offline')))
        .mockReturnValue(of([{
          id: 'dispatch-1', inventoryItemId: null, itemName: 'Monitor', sku: 'MON-00001',
          office: 'Main office', quantity: 3, createdAt: '2026-01-01T10:00:00Z',
          status: 'Received', events: [
            { id: 'event-1', status: 'Packaged', createdAt: '2026-01-01T10:00:00Z' },
            { id: 'event-2', status: 'Delivering', createdAt: '2026-01-01T10:01:00Z' },
            { id: 'event-3', status: 'Received', createdAt: '2026-01-01T10:02:00Z' },
          ],
        }]));
      TestBed.configureTestingModule({
        providers: [provideRouter([]), { provide: InventoryService, useValue: { dispatchHistory: history } }],
      });
      const fixture = TestBed.createComponent(DispatchHistory);
      fixture.detectChanges();
      await vi.advanceTimersByTimeAsync(0);
      fixture.detectChanges();
      expect((fixture.nativeElement as HTMLElement).textContent).toContain('Retrying automatically');
      await vi.advanceTimersByTimeAsync(3_000);
      fixture.detectChanges();
      const text = (fixture.nativeElement as HTMLElement).textContent!;
      expect(history).toHaveBeenCalledTimes(2);
      expect(text).toContain('Received');
      expect(text).not.toContain('Retrying automatically');
    } finally {
      vi.useRealTimers();
    }
});
