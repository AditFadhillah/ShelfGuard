import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatError, MatFormField, MatLabel } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { catchError, of } from 'rxjs';
import { TeamService } from '../../../core/services/team.service';
import { TeamMember } from '../../../core/models/user.model';
import { OfficeService } from '../../../core/services/office.service';
import { Office } from '../../../core/models/office.model';

@Component({
  selector: 'app-team-settings',
  imports: [MatTableModule, ReactiveFormsModule, MatButton, MatError, MatFormField, MatLabel, MatInput],
  templateUrl: './team-settings.html',
})
export class TeamSettings {
  private readonly officeService = inject(OfficeService);
  private readonly snackBar = inject(MatSnackBar);
  protected readonly columns = ['name', 'email', 'role'];
  protected readonly teamFailed = signal(false);
  protected readonly officesFailed = signal(false);
  protected readonly offices = signal<Office[] | null>(null);
  protected readonly saving = signal(false);
  protected readonly name = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.pattern(/\S/), Validators.maxLength(255)],
  });
  protected readonly members = toSignal(inject(TeamService).getMembers().pipe(
    catchError(() => {
      this.teamFailed.set(true);
      return of([] as TeamMember[]);
    }),
  ), { initialValue: null });

  constructor() {
    this.officeService.list().subscribe({
      next: (offices) => this.offices.set(offices),
      error: () => this.officesFailed.set(true),
    });
  }

  protected addOffice(): void {
    if (this.name.invalid || this.saving()) return;
    this.saving.set(true);
    this.officeService.create(this.name.value.trim()).subscribe({
      next: (office) => {
        this.offices.update((offices) => [...(offices ?? []), office].sort((a, b) => a.name.localeCompare(b.name)));
        this.name.reset();
        this.saving.set(false);
        this.snackBar.open('Office added', 'Dismiss', { duration: 3000 });
      },
      error: (error: HttpErrorResponse) => {
        this.saving.set(false);
        this.snackBar.open(error.status === 409 ? 'Office already exists' : 'Could not add office', 'Dismiss', {
          duration: 5000,
        });
      },
    });
  }
}
