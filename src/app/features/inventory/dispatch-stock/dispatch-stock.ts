import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, input, signal, viewChild } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCard, MatCardContent, MatCardHeader, MatCardTitle } from '@angular/material/card';
import { MatError, MatFormField, MatHint, MatLabel } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { catchError, EMPTY, fromEvent, startWith, Subscription, switchMap } from 'rxjs';
import { InventoryService } from '../../../core/services/inventory.service';
import { OfficeService } from '../../../core/services/office.service';
import { integerValidator } from '../inventory-form/inventory-form.validators';

@Component({
  selector: 'app-dispatch-stock',
  imports: [
    ReactiveFormsModule, MatButton, MatCard, MatCardContent, MatCardHeader, MatCardTitle,
    MatError, MatFormField, MatHint, MatLabel, MatSelect, MatOption,
  ],
  templateUrl: './dispatch-stock.html',
  styleUrl: '../receive-delivery/receive-delivery.css',
})
export class DispatchStock {
  readonly id = input.required<string>();
  private readonly inventory = inject(InventoryService);
  private readonly officeService = inject(OfficeService);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly router = inject(Router);
  private readonly snackBar = inject(MatSnackBar);
  private readonly quantitySelect = viewChild<MatSelect>('quantitySelect');
  private scrollSubscription?: Subscription;
  private readonly loadedCount = signal(100);
  protected readonly failed = signal(false);
  protected readonly officesFailed = signal(false);
  protected readonly saving = signal(false);
  protected readonly quantity = new FormControl<number | null>(null, [
    Validators.required, Validators.min(1), Validators.max(2147483647), integerValidator,
  ]);
  protected readonly office = new FormControl('', { nonNullable: true, validators: [Validators.required] });
  protected readonly form = new FormGroup({ quantity: this.quantity, office: this.office });

  protected readonly offices = toSignal(this.officeService.list().pipe(
    catchError(() => {
      this.officesFailed.set(true);
      this.snackBar.open('Could not load offices', 'Dismiss', { duration: 5000 });
      return EMPTY;
    }),
  ), { initialValue: null });

  protected readonly item = toSignal(toObservable(this.id).pipe(
    switchMap((id) => this.inventory.getById(id).pipe(
      catchError(() => {
        this.failed.set(true);
        this.snackBar.open('Could not load the item', 'Dismiss', { duration: 3000 });
        return EMPTY;
      }),
    )),
  ));
  private readonly formValue = toSignal(this.form.valueChanges.pipe(startWith(this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });
  private readonly formStatus = toSignal(this.form.statusChanges.pipe(startWith(this.form.status)), {
    initialValue: this.form.status,
  });
  protected readonly quantities = computed(() => {
    const stock = this.item()?.stock ?? 0;
    return Array.from({ length: Math.min(Math.max(0, stock), this.loadedCount()) }, (_, index) => index + 1);
  });
  protected readonly newStock = computed(() => {
    const item = this.item();
    const quantity = this.formValue().quantity;
    return item && Number.isInteger(quantity) && quantity! > 0 && quantity! <= item.stock
      ? item.stock - quantity!
      : null;
  });
  protected readonly canSubmit = computed(
    () => !!this.item() && this.formStatus() === 'VALID' && this.newStock() !== null &&
      !!this.offices()?.some((office) => office.id === this.formValue().office) && !this.saving(),
  );

  constructor() {
    this.destroyRef.onDestroy(() => this.scrollSubscription?.unsubscribe());
  }

  protected onQuantityPanel(open: boolean): void {
    this.scrollSubscription?.unsubscribe();
    if (!open) return;
    const panel = this.quantitySelect()?.panel?.nativeElement;
    if (!panel) return;
    this.scrollSubscription = fromEvent(panel, 'scroll').subscribe(() => {
      if (panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 80) {
        this.loadedCount.update((count) => Math.min(count + 100, this.item()?.stock ?? 0));
      }
    });
  }

  protected submit(): void {
    const item = this.item();
    if (!item || !this.canSubmit()) return;
    const { quantity, office } = this.form.getRawValue();
    if (quantity === null) return;
    const officeName = this.offices()?.find((candidate) => candidate.id === office)?.name;
    if (!officeName) return;
    this.saving.set(true);
    this.inventory.dispatch(item.id, quantity, office).subscribe({
      next: (updated) => {
        this.snackBar.open(`Sent ${quantity} ${item.name} to ${officeName}; ${updated.stock} remain`, 'Dismiss', {
          duration: 4000,
        });
        this.router.navigateByUrl('/inventory');
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.snackBar.open(
          error.status === 409 ? 'Not enough stock. Reload the page and try again.' : 'Could not send stock to office',
          'Dismiss',
          { duration: 5000 },
        );
      },
    });
  }
}
