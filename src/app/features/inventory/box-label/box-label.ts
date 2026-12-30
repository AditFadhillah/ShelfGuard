import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, computed, effect, ElementRef, HostListener, inject, input, signal, viewChildren } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel, MatError } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import JsBarcode from 'jsbarcode';
import { catchError, EMPTY, startWith, switchMap } from 'rxjs';
import { InventoryItem } from '../../../core/models/inventory.model';
import { InventoryService } from '../../../core/services/inventory.service';
import { integerValidator } from '../inventory-form/inventory-form.validators';

const MAX_LABELS = 10;

@Component({
  selector: 'app-box-label',
  imports: [DatePipe, ReactiveFormsModule, MatButton, MatFormField, MatLabel, MatError, MatInput, RouterLink],
  templateUrl: './box-label.html',
  styleUrl: './box-label.css',
})
export class BoxLabel {
  readonly id = input.required<string>();
  private readonly inventory = inject(InventoryService);
  private readonly snackBar = inject(MatSnackBar);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly barcodes = viewChildren<ElementRef<SVGElement>>('barcode');

  protected readonly item = signal<InventoryItem | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly barcodeError = signal(false);
  protected readonly printDate = signal(new Date());
  protected readonly maxLabels = MAX_LABELS;
  protected readonly quantity = new FormControl<number | null>(1, {
    validators: [Validators.required, Validators.min(1), Validators.max(MAX_LABELS), integerValidator],
  });
  private readonly quantityValue = toSignal(this.quantity.valueChanges.pipe(startWith(this.quantity.value)), {
    initialValue: this.quantity.value,
  });
  protected readonly labels = computed(() => {
    const quantity = this.quantityValue();
    return quantity !== null && Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_LABELS
      ? Array.from({ length: quantity }, (_, index) => index)
      : [];
  });

  constructor() {
    toObservable(this.id).pipe(
      switchMap((id) => {
        this.loading.set(true);
        this.failed.set(false);
        this.item.set(null);
        return this.inventory.getById(id).pipe(
          catchError(() => {
            this.loading.set(false);
            this.failed.set(true);
            this.snackBar.open('Could not load the item', 'Dismiss', { duration: 3000 });
            return EMPTY;
          }),
        );
      }),
      takeUntilDestroyed(),
    ).subscribe((item) => {
      this.item.set(item);
      this.loading.set(false);
    });

    effect(() => {
      const item = this.item();
      const barcodes = this.barcodes();
      if (!item || !barcodes.length) return;
      try {
        for (const barcode of barcodes) {
          JsBarcode(barcode.nativeElement, item.sku, { format: 'CODE128', displayValue: false, margin: 20 });
        }
        this.barcodeError.set(false);
      } catch {
        this.barcodeError.set(true);
      }
    });
  }

  protected print(): void {
    window.print();
  }

  @HostListener('window:beforeprint')
  protected updatePrintDate(): void {
    this.printDate.set(new Date());
    this.changeDetector.detectChanges();
  }
}
