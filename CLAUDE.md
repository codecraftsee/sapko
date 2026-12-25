# Šapko Frontend — Claude Instructions

## Tech Stack
- Angular 22 (standalone components, signals, new control flow `@if` / `@for`)
- TypeScript strict mode
- RxJS (via HttpClient)
- SCSS
- UI language: Serbian (Latin script)

## Start Dev Server
```bash
npm install
npm start   # ng serve on http://localhost:4200
```

Backend expected at `http://localhost:8001` (see `src/environments/environment.ts`).

## Structure
- `src/app/core/` — services, guards, interceptors, models (app-wide singletons)
- `src/app/features/` — feature pages: `home`, `auth`, `adoption`, `urgent`, `donors`, `account`
- `src/app/layout/` — chrome: navbar, footer
- `src/app/shared/` — reusable components (to add as needed)
- `src/environments/` — `environment.ts` (dev) and `environment.prod.ts`

## Routes (Serbian URL slugs)
| Path | Component |
|------|-----------|
| `/` | Home — hero + pillars |
| `/udomi` | Adoption listings |
| `/urgentno` | Urgent help board (all types, filterable) |
| `/donori` | Donor registry info + CTA |
| `/donori/prijava` | Register a pet as a blood donor (guarded) |
| `/prijava` | Login |
| `/registracija` | Register |
| `/moj-nalog` | Account (guarded), incl. account deletion |
| `/privatnost` | Privacy policy (keep it true to what the app stores and shares) |

## Angular agent tooling
- Official Angular skill installed in `.claude/skills/angular-developer` — follow it for Angular code.
- Angular CLI MCP server configured in `.mcp.json` (`angular-cli`) — prefer its tools for best practices, docs search, build and test.
- App is zoneless (no zone.js); all forms use Signal Forms (`form()` + `[formField]`).
- Run `ng build` and `ng test` before finishing any change.

## Conventions
- Standalone components only, `imports: [...]` in decorator
- Use signals for local component state, RxJS only at HTTP boundary
- Auth token stored in `localStorage` under `sapko.access` / `sapko.refresh`
- `authInterceptor` attaches the Bearer token to every HTTP request
- `authGuard` protects routes that require login
- Dates go through `src/app/shared/dates.ts` (date-fns, Serbian locale): `parseApiDate`, `formatDate(value, 'd. MMMM yyyy.')`, `relativeTime`, `todayIso`. The API sends timestamps as UTC ending in `Z`, and dates as `yyyy-mm-dd`. Don't call `toLocaleDateString` or build date strings by hand.

## Scripts
- `npm start` — dev server (`ng serve`)
- `npm test` — run tests (`ng test` via Vitest)
- `npm run build` — production build

---

## TypeScript Best Practices

- Use strict type checking (already enabled in tsconfig)
- Prefer type inference when the type is obvious
- Never use `any` — use `unknown` when type is uncertain
- Always define return types for public methods
- Use interfaces for data shapes, types for unions/aliases
- Private class members use ES `#` (`readonly #http = inject(HttpClient)`, `#save()`), not the `private` modifier. Exception: `viewChild()`/`viewChildren()`/`contentChild()` fields stay `private`, because Angular's compiler rejects `#` on queries.
- Write standalone helpers as arrow functions (`export const formatDate = (iso: string): string => …`), not `function` declarations. A `const` is not hoisted: define it before any top-level code that calls it at load time.

---