import { Service, inject } from '@angular/core';
import { HttpClient, HttpEvent } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Pet, PetPhoto, Sex, Size, Species } from '../models/api.models';

export interface PetPayload {
  species: Species;
  name: string;
  age_years?: number | null;
  sex?: Sex | null;
  breed?: string | null;
  size?: Size | null;
  weight_kg?: number | null;
  description?: string | null;
  vaccinated?: boolean;
  neutered?: boolean;
}

@Service()
export class PetService {
  readonly #http = inject(HttpClient);
  readonly #base = `${environment.apiUrl}/api/pets`;

  /** The logged-in user's pets. */
  mine(): Observable<Pet[]> {
    return this.#http.get<Pet[]>(this.#base);
  }

  get(id: string): Observable<Pet> {
    return this.#http.get<Pet>(`${this.#base}/${id}`);
  }

  create(payload: PetPayload): Observable<Pet> {
    return this.#http.post<Pet>(this.#base, payload);
  }

  update(id: string, payload: Partial<PetPayload>): Observable<Pet> {
    return this.#http.put<Pet>(`${this.#base}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.#http.delete<void>(`${this.#base}/${id}`);
  }

  /** Upload one photo; emits HTTP events so callers can show progress. */
  uploadPhoto(petId: string, file: File): Observable<HttpEvent<PetPhoto>> {
    const body = new FormData();
    body.append('file', file);
    return this.#http.post<PetPhoto>(`${this.#base}/${petId}/photos`, body, { reportProgress: true, observe: 'events' });
  }

  deletePhoto(petId: string, photoId: string): Observable<void> {
    return this.#http.delete<void>(`${this.#base}/${petId}/photos/${photoId}`);
  }

  /** Make a photo the cover (first); returns the reordered list. */
  setCover(petId: string, photoId: string): Observable<PetPhoto[]> {
    return this.#http.post<PetPhoto[]>(`${this.#base}/${petId}/photos/${photoId}/cover`, {});
  }
}
