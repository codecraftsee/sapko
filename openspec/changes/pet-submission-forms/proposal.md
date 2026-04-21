## Why

Users can currently browse adoption listings, donors, and urgent requests, but have no way to create them through the UI. Adding submission forms makes the platform bidirectional — users can actively contribute content.

> **Forms approach**: All forms use Angular Signal Forms (`signal()` + `form()` + `[formField]` directive). Each form model is a `signal<T>()`, wrapped with `form(model, schema)` for validation. Field state (`valid()`, `touched()`, `errors()`) is reactive. No `ReactiveFormsModule` or `FormGroup`. Submission reads from the model signal directly.

## What Changes

- Add a form to register a pet as a blood donor (`/donori/registruj`) — authentication required
- Add a form to list a pet for adoption (`/udomi/dodaj`) — authentication required
- Add a form to create an urgent post (`/urgentno/novo`) — authentication required
- Each form creates a `Pet` entity (if one doesn't already exist) and then the corresponding listing/request
- Add CTA buttons on existing pages (`/donori`, `/udomi`, `/urgentno`) linking to the respective forms
- Extend `AdoptionService`, `UrgentService`, and a new `DonorService` with `create` methods

## Capabilities

### New Capabilities

- `register-donor-pet`: Form for registering a pet as a blood donor — pet details (species, name, age, sex, weight, blood group) and donation consent confirmation
- `add-adoption-pet`: Form for listing a pet for adoption — pet details (species, name, age, sex, size, description, vaccinated/neutered) and city
- `add-urgent-post`: Form for creating an urgent post — type selection (`UrgentType`), title, description, city, species, deadline, contact phone

### Modified Capabilities

## Impact

- **New components**: `DonorFormComponent`, `AdoptionFormComponent`, `UrgentFormComponent` in their respective feature folders
- **New service**: `DonorService` (`/api/donors`) for managing donor registrations
- **Service changes**: `AdoptionService` and `UrgentService` already have `create` methods — no breaking changes
- **Routes**: 3 new routes protected by `authGuard`
- **CTA changes**: `donors-info.component.ts`, `adoption-list.component.ts`, `urgent-board.component.ts` each get an add button
- **Models**: No changes to `api.models.ts` — all required types already exist (`Pet`, `AdoptionListing`, `DonorRegistration`, `UrgentRequest`)
