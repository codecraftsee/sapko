## ADDED Requirements

### Requirement: User can list a pet for adoption
An authenticated user SHALL be able to navigate to `/udomi/dodaj` and submit a form that creates a new `Pet` record followed by an `AdoptionListing` record. The form SHALL use Angular Signal Forms (`signal()` + `form()` + `[formField]`).

#### Scenario: Unauthenticated user is redirected
- **WHEN** an unauthenticated user navigates to `/udomi/dodaj`
- **THEN** `authGuard` redirects them to `/prijava`

#### Scenario: Form renders all required and optional fields
- **WHEN** an authenticated user navigates to `/udomi/dodaj`
- **THEN** the form displays: species (required), name (required), age (optional), sex (optional), size (optional), breed (optional), description (optional), vaccinated (checkbox), neutered (checkbox), city (required)

#### Scenario: Validation blocks submission with missing required fields
- **WHEN** the user submits the form without species, name, or city
- **THEN** the form SHALL NOT submit and SHALL display field-level error messages

#### Scenario: Successful adoption listing creation
- **WHEN** the user fills all required fields and submits
- **THEN** the system SHALL call `POST /api/pets` with pet details, then `POST /api/adoption` with `{ pet_id, city }`
- **THEN** on success, the user is redirected to `/udomi`

#### Scenario: API error is displayed
- **WHEN** either API call fails
- **THEN** the form SHALL display a user-facing error message and remain on the form page

### Requirement: Adoption page has a CTA to add a pet
The `/udomi` page SHALL display a button that navigates to `/udomi/dodaj`. The button SHALL only be visible to authenticated users.

#### Scenario: Authenticated user sees add pet CTA
- **WHEN** an authenticated user visits `/udomi`
- **THEN** a "Dodaj ljubimca" button is visible and links to `/udomi/dodaj`

#### Scenario: Unauthenticated user does not see add CTA
- **WHEN** an unauthenticated user visits `/udomi`
- **THEN** the add CTA button is NOT rendered
