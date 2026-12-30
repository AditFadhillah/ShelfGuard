import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { INVENTORY_SEED } from '../../../core/data/mock-data';
import { InventoryService } from '../../../core/services/inventory.service';
import { DispatchStock } from './dispatch-stock';

describe('DispatchStock', () => {
  const dispatch = vi.fn();
  const item = INVENTORY_SEED[0];

  async function setup() {
    dispatch.mockReset();
    dispatch.mockReturnValue(of({ ...item, stock: 0 }));
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: InventoryService, useValue: { getById: () => of(item), dispatch } }],
    });
    const fixture = TestBed.createComponent(DispatchStock);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.componentRef.setInput('id', item.id);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const submit = () => el.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    const set = async (control: string, value: string) => {
      const input = el.querySelector<HTMLInputElement>(`input[formControlName="${control}"]`)!;
      input.value = value;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { fixture, el, navigate, submit, set };
  }

  it('requires an office and prevents sending more than the available stock', async () => {
    const { el, submit, set } = await setup();
    expect(submit().disabled).toBe(true);
    await set('office', 'Main office');
    await set('quantity', '43');
    expect(submit().disabled).toBe(true);
    expect(el.textContent).toContain('Cannot send more than the available stock');
    await set('quantity', '1.5');
    expect(submit().disabled).toBe(true);
    await set('quantity', '42');
    expect(el.textContent).toContain('Remaining stock: 0');
    expect(submit().disabled).toBe(false);
  });

  it('submits the office and quantity and leaves the item in inventory', async () => {
    const { submit, set, navigate } = await setup();
    await set('office', ' Main office ');
    await set('quantity', '42');
    submit().click();
    expect(dispatch).toHaveBeenCalledWith(item.id, 42, 'Main office');
    expect(navigate).toHaveBeenCalledWith('/inventory');
  });

  it('stays on the page when the backend rejects a dispatch', async () => {
    const { submit, set, navigate } = await setup();
    dispatch.mockReturnValue(throwError(() => ({ status: 409 })));
    await set('office', 'Main office');
    await set('quantity', '1');
    submit().click();
    expect(navigate).not.toHaveBeenCalled();
  });
});
