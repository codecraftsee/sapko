import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Pet } from '../models/api.models';

export interface CreatePetPayload {
  species: 'dog' | 'cat';
  name: string;
  age_years?: number;
  sex?: 'male' | 'female';
  size?: 'small' | 'medium' | 'large';
  breed?: string;
  weight_kg?: number;
  description?: string;
  vaccinated?: boolean;
  neutered?: boolean;
}

@Injectable({ providedIn: 'root' })
export class PetService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/api/pets`;

  create(payload: CreatePetPayload) {
    return this.http.post<Pet>(this.base, payload);
  }
}
