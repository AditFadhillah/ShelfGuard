import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TeamService } from '../../../core/services/team.service';
import { OfficeService } from '../../../core/services/office.service';
import { TEAM_SEED } from '../../../core/data/mock-data';
import { TeamSettings } from './team-settings';

describe('TeamSettings', () => {
  it('renders one row per team member', async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: TeamService, useValue: { getMembers: () => of([...TEAM_SEED]) } },
        { provide: OfficeService, useValue: { list: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(TeamSettings);
    await fixture.whenStable();

    expect((fixture.nativeElement as HTMLElement).querySelectorAll('tr[mat-row]')).toHaveLength(5);
  });

  it('adds an office and displays it', async () => {
    const create = vi.fn().mockReturnValue(of({ id: 'new-id', name: 'Roskilde' }));
    TestBed.configureTestingModule({
      providers: [
        { provide: TeamService, useValue: { getMembers: () => of([]) } },
        { provide: OfficeService, useValue: { list: () => of([{ id: 'one', name: 'Lyngby' }]), create } },
      ],
    });
    const fixture = TestBed.createComponent(TeamSettings);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input')!;
    input.value = ' Roskilde ';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(create).toHaveBeenCalledWith('Roskilde');
    expect(fixture.nativeElement.textContent).toContain('Roskilde');
    expect(fixture.nativeElement.textContent).toContain('Lyngby');
  });

  it('shows loading errors rather than an empty team or office list', async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: TeamService, useValue: { getMembers: () => throwError(() => new Error('offline')) } },
        { provide: OfficeService, useValue: { list: () => throwError(() => new Error('offline')) } },
      ],
    });
    const fixture = TestBed.createComponent(TeamSettings);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Could not load team members');
    expect(fixture.nativeElement.textContent).toContain('Could not load offices');
    expect((fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button')!.disabled).toBe(true);
  });
});
