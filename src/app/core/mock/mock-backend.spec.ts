import { HttpRequest } from '@angular/common/http';
import { MockBackend } from './mock-backend';

describe('mock dispatch tracking', () => {
  it('creates offices, rejects duplicates, and uses the selected name in dispatch history', () => {
    const backend = new MockBackend();
    const created = backend.handle(new HttpRequest('POST', '/api/offices', { name: ' Roskilde ' })).body as { id: string };
    expect(() => backend.handle(new HttpRequest('POST', '/api/offices', { name: 'roskilde' })))
      .toThrow(expect.objectContaining({ status: 409 }));
    backend.handle(new HttpRequest('POST', '/api/inventory/itm-001/dispatch', { quantity: 1, officeId: created.id }));
    expect(backend.handle(new HttpRequest('GET', '/api/dispatches')).body).toMatchObject([{ office: 'Roskilde' }]);
  });

  it('records each simulated stage only after a full minute', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-01-01T10:00:00Z'));
      const backend = new MockBackend();
      backend.handle(new HttpRequest('POST', '/api/inventory/itm-001/dispatch', { quantity: 1, officeId: 'default-lyngby' }));
      const history = () => backend.handle(new HttpRequest('GET', '/api/dispatches')).body;

      expect(history()).toMatchObject([{ status: 'Packaged', events: [{ status: 'Packaged' }] }]);
      vi.advanceTimersByTime(59_999);
      expect(history()).toMatchObject([{ status: 'Packaged', events: [{ status: 'Packaged' }] }]);
      vi.advanceTimersByTime(1);
      expect(history()).toMatchObject([{ status: 'Delivering', events: [{ status: 'Packaged' }, { status: 'Delivering' }] }]);
      vi.advanceTimersByTime(59_999);
      expect(history()).toMatchObject([{ status: 'Delivering' }]);
      vi.advanceTimersByTime(1);
      expect(history()).toMatchObject([{
        status: 'Received', events: [{ status: 'Packaged' }, { status: 'Delivering' }, { status: 'Received' }],
      }]);
      vi.advanceTimersByTime(60_000);
      expect(history()).toMatchObject([{ status: 'Received', events: [{}, {}, {}] }]);
    } finally {
      vi.useRealTimers();
    }
  });
});
