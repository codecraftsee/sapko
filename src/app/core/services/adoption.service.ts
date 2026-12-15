import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdoptionListing, AdoptionStatus, Species } from '../models/api.models';

@Service()
export class AdoptionService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/adoption`;

  list(filters: { species?: Species; city?: string; limit?: number } = {}): Observable<AdoptionListing[]> {
    let params = new HttpParams();
    if (filters.species) params = params.set('species', filters.species);
    if (filters.city) params = params.set('city', filters.city);
    if (filters.limit != null) params = params.set('limit', String(filters.limit));
    return this.http.get<AdoptionListing[]>(this.base, { params });
  }

  /** The logged-in user's listings in any status. */
  mine(): Observable<AdoptionListing[]> {
    return this.http.get<AdoptionListing[]>(`${this.base}/mine`);
  }

  get(id: string): Observable<AdoptionListing> {
    return this.http.get<AdoptionListing>(`${this.base}/${id}`);
  }

  create(payload: { pet_id: string; city: string }): Observable<AdoptionListing> {
    return this.http.post<AdoptionListing>(this.base, payload);
  }

  update(id: string, payload: { city?: string; status?: AdoptionStatus }): Observable<AdoptionListing> {
    return this.http.put<AdoptionListing>(`${this.base}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
