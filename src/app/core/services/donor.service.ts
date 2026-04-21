import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { BloodGroup, DonorRegistration } from '../models/api.models';

export interface CreateDonorPayload {
  pet_id: string;
  blood_group: BloodGroup;
  consent: boolean;
}

@Injectable({ providedIn: 'root' })
export class DonorService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/donors`;

  create(payload: CreateDonorPayload) {
    return this.http.post<DonorRegistration>(this.base, payload);
  }
}
