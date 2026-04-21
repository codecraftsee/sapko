## ADDED Requirements

### Requirement: User can register a pet as a blood donor
An authenticated user SHALL be able to navigate to `/donori/registruj` and submit a form that creates a new `Pet` record followed by a `DonorRegistration` record. The form SHALL use Angular Signal Forms (`signal()` + `form()` + `[formField]`).

#### Scenario: Unauthenticated user is redirected
- **WHEN** an unauthenticated user navigates to `/donori/registruj`
- **THEN** `authGuard` redirects them to `/prijava`

#### Scenario: Form renders all required fields
- **WHEN** an authenticated user navigates to `/donori/registruj`
- **THEN** the form displays: species (dog/cat), name, age (years), sex, weight (kg), blood group, and a consent checkbox

#### Scenario: Validation blocks submission with missing required fields
- **WHEN** the user submits the form with any required field empty (name, species, blood_group, consent)
- **THEN** the form SHALL NOT submit and SHALL display field-level error messages

#### Scenario: Successful donor registration
- **WHEN** the user fills all required fields and submits
- **THEN** the system SHALL call `POST /api/pets` with pet details, then `POST /api/donors` with `{ pet_id, blood_group, consent: true }`
- **THEN** on success, the user is redirected to `/donori`

#### Scenario: API error is displayed
- **WHEN** either API call fails
- **THEN** the form SHALL display a user-facing error message and remain on the form page

### Requirement: Donors page has a CTA to register a donor
The `/donori` page SHALL display a prominent button that navigates to `/donori/registruj`. The button SHALL only be visible to authenticated users.

#### Scenario: Authenticated user sees register CTA
- **WHEN** an authenticated user visits `/donori`
- **THEN** a "Registruj donora" button is visible and links to `/donori/registruj`

#### Scenario: Unauthenticated user does not see register CTA
- **WHEN** an unauthenticated user visits `/donori`
- **THEN** the register CTA button is NOT rendered
