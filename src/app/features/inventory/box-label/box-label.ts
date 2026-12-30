import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectorRef, Component, effect, ElementRef, HostListener, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatFormField, MatLabel, MatError } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import JsBarcode from 'jsbarcode';
import { catchError, EMPTY, switchMap } from 'rxjs';
import { InventoryItem } from '../../../core/models/inventory.model';
import { InventoryService } from '../../../core/services/inventory.service';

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
  private readonly barcode = viewChild<ElementRef<SVGElement>>('barcode');

  protected readonly item = signal<InventoryItem | null>(null);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly saving = signal(false);
  protected readonly barcodeError = signal(false);
  protected readonly printDate = signal(new Date());
  protected readonly location = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(255)],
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
      this.location.setValue(item.storageLocation ?? '');
      this.item.set(item);
      this.loading.set(false);
    });

    effect(() => {
      const item = this.item();
      const barcode = this.barcode();
      if (!item || !barcode) return;
      try {
        JsBarcode(barcode.nativeElement, item.sku, { format: 'CODE128', displayValue: false, margin: 10 });
        this.barcodeError.set(false);
      } catch {
        this.barcodeError.set(true);
      }
    });
  }

  protected saveLocation(): void {
    const item = this.item();
    const location = this.location.value.trim();
    if (!item || !location || this.location.invalid || this.saving()) return;
    this.saving.set(true);
    this.inventory.updateLocation(item.id, location).subscribe({
      next: (updated) => {
        this.item.set(updated);
        this.location.setValue(updated.storageLocation ?? '');
        this.saving.set(false);
        this.snackBar.open('Storage location saved', 'Dismiss', { duration: 3000 });
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        const detail = error.status === 0
          ? 'Cannot contact the backend. Check the connection and restart the server.'
          : typeof error.error?.error === 'string'
            ? error.error.error
            : 'Could not save the storage location';
        this.snackBar.open(detail, 'Dismiss', { duration: 5000 });
      },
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
