## Context

The platform currently has read-only listing pages for adoption (`/udomi`), donors (`/donori`), and urgent posts (`/urgentno`). Users authenticated via JWT can browse but cannot submit content. All required API models (`Pet`, `AdoptionListing`, `DonorRegistration`, `UrgentRequest`) are already defined. The backend `create` endpoints exist on `AdoptionService` and `UrgentService`; a `DonorService` needs to be added for `/api/donors`.

## Goals / Non-Goals

**Goals:**
- Three auth-guarded form pages for submitting pet listings across all three categories
- Use Angular Signal Forms (`signal()` + `form()` + `[formField]`) — no `ReactiveFormsModule`
- Inline CTA buttons on existing listing pages that route to the new form pages
- After successful submission, redirect back to the corresponding listing page

**Non-Goals:**
- Photo upload (out of scope for this change)
- Editing or deleting existing listings
- Admin moderation flows
- Pet reuse across forms (each form creates a new `Pet` inline)

## Decisions

### D1: Signal Forms over ReactiveFormsModule
Use Angular Signal Forms (`signal()` model + `form(model, schema)` + `[formField]` directive). Field state (`valid()`, `touched()`, `errors()`) is reactive without `FormGroup` or `FormControl`. This aligns with the project's signals-first convention and keeps components free of RxJS form streams.

*Alternative considered*: `ReactiveFormsModule` — rejected, project convention is signals only at component state level.

### D2: Inline Pet creation per form (no Pet picker)
Each form includes pet detail fields directly. On submit, the component calls a `PetService.create()` first, then passes the returned `pet_id` to the listing/request create call. No separate pet management UI.

*Alternative considered*: Reuse existing pets from the user's account — requires a `/api/pets?owner=me` endpoint and a pet selector component; deferred to a future change.

### D3: Separate route per form (not modal)
Each form gets its own lazy-loaded route (`/udomi/dodaj`, `/donori/registruj`, `/urgentno/novo`) guarded by `authGuard`. This keeps URL-addressable, shareable, and bookmarkable flows without modal complexity.

*Alternative considered*: Modal dialogs on listing pages — harder to deep-link and less accessible.

### D4: New `PetService` for pet creation
A dedicated `PetService` at `/api/pets` handles `Pet` creation shared across all three forms. `AdoptionService`, `UrgentService` already have `create` methods. `DonorService` is added for `/api/donors`.

### D5: Post-submit redirect
On success, `Router.navigate()` sends the user back to the parent listing page. No toast/snackbar for now — the redirect itself is the confirmation.

## Risks / Trade-offs

- **Two-step API call (Pet + Listing)**: If pet creation succeeds but listing creation fails, an orphaned `Pet` record is created on the backend. → Mitigation: Backend should ideally expose a single composite endpoint; for now, surface the error and let the user retry (the orphaned pet has no visible side effect).
- **Signal Forms API is experimental**: As of Angular 21 the Signal Forms API (`form()`, `[formField]`) is in developer preview. → Mitigation: Isolate form logic inside each component; easy to swap if API changes before stable release.
- **No photo upload**: Listings will appear without images in the listing pages. → Acceptable for initial submission; photo upload is a follow-up capability.

## Migration Plan

1. Add `PetService` and `DonorService` to `src/app/core/services/`
2. Add three new form components under their feature folders
3. Register three new routes (with `authGuard`) in `app.routes.ts`
4. Add CTA buttons to the three existing listing components
5. No data migrations or backend schema changes required
