import { Service, inject } from '@angular/core';
import { HttpClient, HttpEvent, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { MatchSuggestion, Species, UrgentRequest, UrgentStatus, UrgentType } from '../models/api.models';

export type UrgentPhoto = UrgentRequest['photos'][number];

/** What the API accepts when a request is created (`UrgentRequestCreate`). */
export interface UrgentPayload {
  type: UrgentType;
  species?: Species;
  title: string;
  description: string;
  city: string;
  lat?: number;
  lng?: number;
  /** ISO date-time. */
  deadline?: string;
  contact_phone?: string;
  extra_data?: Record<string, unknown>;
}

@Service()
export class UrgentService {
  readonly #http = inject(HttpClient);
  readonly #base = `${environment.apiUrl}/api/urgent`;

  list(filters: {
    type?: UrgentType;
    species?: Species;
    city?: string;
    status?: UrgentStatus;
    near_lat?: number;
    near_lng?: number;
    radius_m?: number;
    since_days?: number;
    limit?: number;
  } = {}): Observable<UrgentRequest[]> {
    let params = new HttpParams();
    if (filters.type) params = params.set('type', filters.type);
    if (filters.species) params = params.set('species', filters.species);
    if (filters.city) params = params.set('city', filters.city);
    if (filters.status) params = params.set('status', filters.status);
    if (filters.near_lat != null) params = params.set('near_lat', String(filters.near_lat));
    if (filters.near_lng != null) params = params.set('near_lng', String(filters.near_lng));
    if (filters.radius_m != null) params = params.set('radius_m', String(filters.radius_m));
    if (filters.since_days != null) params = params.set('since_days', String(filters.since_days));
    if (filters.limit != null) params = params.set('limit', String(filters.limit));
    return this.#http.get<UrgentRequest[]>(this.#base, { params });
  }

  /** The logged-in user's requests in any status. */
  mine(): Observable<UrgentRequest[]> {
    return this.#http.get<UrgentRequest[]>(`${this.#base}/mine`);
  }

  get(id: string): Observable<UrgentRequest> {
    return this.#http.get<UrgentRequest>(`${this.#base}/${id}`);
  }

  create(payload: UrgentPayload): Observable<UrgentRequest> {
    return this.#http.post<UrgentRequest>(this.#base, payload);
  }

  update(
    id: string,
    payload: Partial<Pick<UrgentRequest, 'title' | 'description' | 'city' | 'status' | 'contact_phone' | 'lat' | 'lng' | 'deadline'>>,
  ): Observable<UrgentRequest> {
    return this.#http.put<UrgentRequest>(`${this.#base}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.#http.delete<void>(`${this.#base}/${id}`);
  }

  /** Upload one photo; emits HTTP events so callers can show progress. */
  uploadPhoto(requestId: string, file: File): Observable<HttpEvent<UrgentPhoto>> {
    const body = new FormData();
    body.append('file', file);
    return this.#http.post<UrgentPhoto>(`${this.#base}/${requestId}/photos`, body, { reportProgress: true, observe: 'events' });
  }

  deletePhoto(requestId: string, photoId: string): Observable<void> {
    return this.#http.delete<void>(`${this.#base}/${requestId}/photos/${photoId}`);
  }

  setCover(requestId: string, photoId: string): Observable<UrgentPhoto[]> {
    return this.#http.post<UrgentPhoto[]>(`${this.#base}/${requestId}/photos/${photoId}/cover`, {});
  }

  potentialMatches(id: string) {
    return this.#http.get<MatchSuggestion[]>(`${this.#base}/${id}/potential-matches`);
  }

  confirmMatch(suggestionId: string) {
    return this.#http.post<MatchSuggestion>(`${this.#base}/matches/${suggestionId}/confirm`, {});
  }

  rejectMatch(suggestionId: string) {
    return this.#http.post<MatchSuggestion>(`${this.#base}/matches/${suggestionId}/reject`, {});
  }
}
