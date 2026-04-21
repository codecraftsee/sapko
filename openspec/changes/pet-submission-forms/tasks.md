## 1. Services

- [x] 1.1 Create `PetService` at `src/app/core/services/pet.service.ts` with `create(payload)` calling `POST /api/pets`
- [x] 1.2 Create `DonorService` at `src/app/core/services/donor.service.ts` with `create(payload)` calling `POST /api/donors`

## 2. Routes

- [x] 2.1 Add route `udomi/dodaj` in `app.routes.ts` with `canActivate: [authGuard]`, lazy-loading `AdoptionFormComponent`
- [x] 2.2 Add route `donori/registruj` in `app.routes.ts` with `canActivate: [authGuard]`, lazy-loading `DonorFormComponent`
- [x] 2.3 Add route `urgentno/novo` in `app.routes.ts` with `canActivate: [authGuard]`, lazy-loading `UrgentFormComponent`

## 3. Adoption Form

- [x] 3.1 Create `src/app/features/adoption/adoption-form.component.ts` as a standalone component
- [x] 3.2 Define signal model with fields: `species`, `name`, `age_years`, `sex`, `size`, `breed`, `description`, `vaccinated`, `neutered`, `city`
- [x] 3.3 Wire `form(model, schema)` with `required` validators on `species`, `name`, `city`
- [x] 3.4 Build template using `[formField]` directive for each input; show `errors()` per field on `touched()`
- [x] 3.5 Implement submit handler: call `PetService.create()` then `AdoptionService.create({ pet_id, city })`, redirect to `/udomi` on success
- [x] 3.6 Display API error message on failure
- [x] 3.7 Add "Dodaj ljubimca" CTA button to `adoption-list.component.ts`, visible only when authenticated, linking to `/udomi/dodaj`

## 4. Donor Form

- [x] 4.1 Create `src/app/features/donors/donor-form.component.ts` as a standalone component
- [x] 4.2 Define signal model with fields: `species`, `name`, `age_years`, `sex`, `weight_kg`, `blood_group`, `consent`
- [x] 4.3 Wire `form(model, schema)` with `required` validators on `species`, `name`, `blood_group`, `consent`
- [x] 4.4 Build template using `[formField]` directive for each input; show `errors()` per field on `touched()`
- [x] 4.5 Implement submit handler: call `PetService.create()` then `DonorService.create({ pet_id, blood_group, consent: true })`, redirect to `/donori` on success
- [x] 4.6 Display API error message on failure
- [x] 4.7 Add "Registruj donora" CTA button to `donors-info.component.ts`, visible only when authenticated, linking to `/donori/registruj`

## 5. Urgent Form

- [x] 5.1 Create `src/app/features/urgent/urgent-form.component.ts` as a standalone component
- [x] 5.2 Define signal model with fields: `type`, `title`, `description`, `city`, `species`, `deadline`, `contact_phone`
- [x] 5.3 Wire `form(model, schema)` with `required` validators on `type`, `title`, `description`, `city`
- [x] 5.4 Build template using `[formField]` directive; render `type` as a `<select>` with all `UrgentType` options; show `errors()` per field on `touched()`
- [x] 5.5 Implement submit handler: call `UrgentService.create(payload)`, redirect to `/urgentno` on success
- [x] 5.6 Display API error message on failure
- [x] 5.7 Add "Dodaj oglas" CTA button to `urgent-board.component.ts`, visible only when authenticated, linking to `/urgentno/novo`
