## ADDED Requirements

### Requirement: User can create an urgent post
An authenticated user SHALL be able to navigate to `/urgentno/novo` and submit a form that creates a new `UrgentRequest` record. The form SHALL use Angular Signal Forms (`signal()` + `form()` + `[formField]`).

#### Scenario: Unauthenticated user is redirected
- **WHEN** an unauthenticated user navigates to `/urgentno/novo`
- **THEN** `authGuard` redirects them to `/prijava`

#### Scenario: Form renders all fields
- **WHEN** an authenticated user navigates to `/urgentno/novo`
- **THEN** the form displays: type (required, select from `UrgentType`), title (required), description (required), city (required), species (optional), deadline (optional date), contact phone (optional)

#### Scenario: Validation blocks submission with missing required fields
- **WHEN** the user submits without type, title, description, or city
- **THEN** the form SHALL NOT submit and SHALL display field-level error messages

#### Scenario: Successful urgent post creation
- **WHEN** the user fills all required fields and submits
- **THEN** the system SHALL call `POST /api/urgent` with the full request payload
- **THEN** on success, the user is redirected to `/urgentno`

#### Scenario: API error is displayed
- **WHEN** the API call fails
- **THEN** the form SHALL display a user-facing error message and remain on the form page

### Requirement: Urgent board has a CTA to add an urgent post
The `/urgentno` page SHALL display a button that navigates to `/urgentno/novo`. The button SHALL only be visible to authenticated users.

#### Scenario: Authenticated user sees add post CTA
- **WHEN** an authenticated user visits `/urgentno`
- **THEN** a "Dodaj oglas" button is visible and links to `/urgentno/novo`

#### Scenario: Unauthenticated user does not see add CTA
- **WHEN** an unauthenticated user visits `/urgentno`
- **THEN** the add CTA button is NOT rendered
