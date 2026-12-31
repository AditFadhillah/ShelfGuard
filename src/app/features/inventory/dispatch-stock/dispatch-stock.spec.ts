import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { TestBed } from '@angular/core/testing';
import { MatSelectHarness } from '@angular/material/select/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { INVENTORY_SEED } from '../../../core/data/mock-data';
import { InventoryService } from '../../../core/services/inventory.service';
import { OfficeService } from '../../../core/services/office.service';
import { DispatchStock } from './dispatch-stock';

describe('DispatchStock', () => {
  const dispatch = vi.fn();
  const item = INVENTORY_SEED[0];
  const offices = [{ id: 'office-1', name: 'Lyngby' }, { id: 'office-2', name: 'Næstved' }];

  async function setup(stock = item.stock) {
    dispatch.mockReset();
    dispatch.mockReturnValue(of({ ...item, stock: 0 }));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: InventoryService, useValue: { getById: () => of({ ...item, stock }), dispatch } },
        { provide: OfficeService, useValue: { list: () => of(offices) } },
      ],
    });
    const fixture = TestBed.createComponent(DispatchStock);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.componentRef.setInput('id', item.id);
    await fixture.whenStable();
    const loader = TestbedHarnessEnvironment.loader(fixture);
    const office = await loader.getHarness(MatSelectHarness.with({ selector: '[formControlName="office"]' }));
    const quantity = await loader.getHarness(MatSelectHarness.with({ selector: '[formControlName="quantity"]' }));
    const submit = () => (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[type="submit"]')!;
    return { fixture, navigate, submit, office, quantity };
  }

  it('requires both selections and offers quantities only through available stock', async () => {
    const { fixture, submit, office, quantity } = await setup();
    expect(submit().disabled).toBe(true);
    await office.clickOptions({ text: 'Lyngby' });
    expect(submit().disabled).toBe(true);
    await quantity.open();
    expect(await quantity.getOptions()).toHaveLength(42);
    await quantity.clickOptions({ text: /^42$/ });
    expect(fixture.nativeElement.textContent).toContain('Remaining stock: 0');
    expect(submit().disabled).toBe(false);
  });

  it('submits the selected office ID and quantity', async () => {
    const { submit, office, quantity, navigate } = await setup();
    await office.clickOptions({ text: 'Næstved' });
    await quantity.clickOptions({ text: /^42$/ });
    submit().click();
    expect(dispatch).toHaveBeenCalledWith(item.id, 42, 'office-2');
    expect(navigate).toHaveBeenCalledWith('/inventory');
  });

  it('loads more quantities when the panel is scrolled near the bottom', async () => {
    const { fixture, quantity } = await setup(120);
    await quantity.open();
    expect(await quantity.getOptions()).toHaveLength(100);
    const panel = document.querySelector<HTMLElement>('.mat-mdc-select-panel')!;
    panel.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect(await quantity.getOptions()).toHaveLength(120);
    await quantity.clickOptions({ text: /^120$/ });
    expect(fixture.nativeElement.textContent).toContain('Remaining stock: 0');
  });

  it('initially renders only a bounded set of options for large stock', async () => {
    const { quantity } = await setup(1_000_000);
    await quantity.open();
    expect(await quantity.getOptions()).toHaveLength(100);
  });

  it('does not allow dispatch when stock is zero', async () => {
    const { fixture, submit, office } = await setup(0);
    await office.clickOptions({ text: 'Lyngby' });
    expect(fixture.nativeElement.textContent).toContain('No stock available');
    expect(submit().disabled).toBe(true);
  });

  it('stays on the page when the backend rejects a dispatch', async () => {
    const { submit, office, quantity, navigate } = await setup();
    dispatch.mockReturnValue(throwError(() => ({ status: 409 })));
    await office.clickOptions({ text: 'Lyngby' });
    await quantity.clickOptions({ text: /^1$/ });
    submit().click();
    expect(navigate).not.toHaveBeenCalled();
  });
});
