import { Service, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BloodGroup, DonorRegistration } from '../models/api.models';

export interface DonorPayload {
  pet_id: string;
  blood_group: BloodGroup;
  /** `yyyy-mm-dd`, or null when the pet has not donated yet (or the owner doesn't know). */
  last_donation_date: string | null;
  consent: boolean;
}

/** The blood donor registry: the logged-in user's own registrations (vets see the rest). */
@Service()
export class DonorService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiUrl}/api/donors`;

  mine(): Observable<DonorRegistration[]> {
    return this.http.get<DonorRegistration[]>(`${this.base}/mine`);
  }

  create(payload: DonorPayload): Observable<DonorRegistration> {
    return this.http.post<DonorRegistration>(this.base, payload);
  }

  update(
    id: string,
    payload: Partial<Pick<DonorRegistration, 'blood_group' | 'last_donation_date' | 'active'>>,
  ): Observable<DonorRegistration> {
    return this.http.put<DonorRegistration>(`${this.base}/${id}`, payload);
  }

  delete(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
