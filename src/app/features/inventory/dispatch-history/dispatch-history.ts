import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatSnackBar } from '@angular/material/snack-bar';
import { RouterLink } from '@angular/router';
import { catchError, EMPTY, exhaustMap, tap, timer } from 'rxjs';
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
  protected readonly dispatches = toSignal(timer(0, 3_000).pipe(
    exhaustMap(() => this.inventory.dispatchHistory().pipe(
      tap(() => {
        this.loading.set(false);
        this.failed.set(false);
      }),
      catchError(() => {
        this.loading.set(false);
        if (!this.failed()) this.snackBar.open('Could not refresh dispatch history', 'Dismiss', { duration: 3000 });
        this.failed.set(true);
        return EMPTY;
      }),
    )),
  ), { initialValue: [] });
}
