import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, tap } from 'rxjs';
import { InventoryService } from '../../../core/services/inventory.service';

@Component({
  selector: 'app-dispatch-history',
  imports: [DatePipe, MatButton, RouterLink],
  templateUrl: './dispatch-history.html',
  styleUrl: './dispatch-history.css',
})
export class DispatchHistory {
  private readonly inventory = inject(InventoryService);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly loading = signal(true);
  protected readonly failed = signal(false);
  protected readonly dispatches = toSignal(this.inventory.dispatchHistory().pipe(
    tap(() => this.loading.set(false)),
    catchError(() => {
      this.loading.set(false);
      this.failed.set(true);
      this.snackBar.open('Could not load dispatch history', 'Dismiss', { duration: 3000 });
      return EMPTY;
    }),
  ), { initialValue: [] });
}
