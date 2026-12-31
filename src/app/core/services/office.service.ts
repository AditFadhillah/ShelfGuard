import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Office } from '../models/office.model';

@Injectable({ providedIn: 'root' })
export class OfficeService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/api/offices`;

  list(): Observable<Office[]> {
    return this.http.get<Office[]>(this.apiUrl);
  }

  create(name: string): Observable<Office> {
    return this.http.post<Office>(this.apiUrl, { name });
  }
}
