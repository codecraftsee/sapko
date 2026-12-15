---
name: run-sapko
description: Run, start and drive the Šapko frontend together with its local API, click through flows (post an adoption listing, an urgent help request or a lost/found report, log in, upload photos, pick a map location) and take screenshots. Use when asked to run the app, start the dev server, do manual or browser checks of a change or PR, reproduce a UI bug, or screenshot a page.
---

Šapko is an Angular 22 SPA (zoneless, Signal Forms) talking to the FastAPI backend in the sibling repo `../sapko-api`. To use it as an agent you start both servers in the background, then pipe commands to **`.claude/skills/run-sapko/driver.cjs`**. That driver runs headless system Chrome through `playwright-core`, one command per line from stdin.

All paths are relative to the frontend repo root (`sapko/`). The commands below were run on Windows 11 in Git Bash, the Bash tool's shell. The stop command is PowerShell.

## Prerequisites

- Google Chrome installed (the driver uses `channel: 'chrome'`, so there is no browser download).
- `../sapko-api` cloned, with its venv at `../sapko-api/venv` and a `.env` (see that repo's README, "Quick start (Windows)").
- `npm install` done in this repo.

## Setup (once)

```bash
npm install --prefix .claude/skills/run-sapko --silent
```

This installs `playwright-core` into the skill folder, which is gitignored. It does not touch the app's `package.json`.

## Start the servers

Run each of these with `run_in_background: true`. They don't exit.

```bash
cd ../sapko-api && mkdir -p ../sapko/.claude/skills/run-sapko/shots && RESEND_API_KEY= SUPABASE_URL= SUPABASE_KEY= FRONTEND_URL=http://localhost:4200 venv/Scripts/uvicorn.exe app.main:app --port 8001 > ../sapko/.claude/skills/run-sapko/shots/api.log 2>&1
```

```bash
npx ng serve --port 4200 > .claude/skills/run-sapko/shots/web.log 2>&1
```

Then wait until both answer. This takes about 20–40 s the first time:

```bash
timeout 120 bash -c 'until curl -sf -o /dev/null http://localhost:8001/docs && curl -sf -o /dev/null http://localhost:4200; do sleep 2; done'; echo rc=$?
```

The empty `RESEND_API_KEY` / `SUPABASE_*` values are deliberate (see Gotchas).

## Run (agent path): drive it

```bash
node .claude/skills/run-sapko/driver.cjs <<'EOF'
register
nav /urgentno/novi
wait label.blood select
upload input[type=file][multiple] | 3
fill label.ui-field:has-text("Naslov") input | Hitno potrebna krv za Medu
fill label.ui-field:has-text("Opis") textarea | Meda je na operaciji u ambulanti na Voždovcu.
check .submit input[type=checkbox]
click button[type=submit]
waiturl /urgentno/[0-9a-f-]{36}$
set id url.split('/').pop()
wait app-photo-gallery .photo img
count app-photo-gallery .thumb
click app-photo-gallery .thumb >> nth=1
attr app-photo-gallery .thumb >> nth=1 | aria-pressed
click button:has-text("Pomoć je stigla")
text .ui-alert, [role=status]
shot urgent-detail
nav /izgubljeno-nadjeno/${id}
waiturl /urgentno/${id}$
errors
EOF
```

Each command is echoed as `> cmd`, followed by any output. On the first failure the driver prints `ERROR …`, saves `shots/error.png` and exits 1. Screenshots go to `.claude/skills/run-sapko/shots/<name>.png`. **Open the screenshot and look at it.**

Map picker plus duplicate check (lost/found report):

```bash
printf '%s\n' 'register' 'nav /prijavi/izgubljen' 'fill #title | Izgubljen pas Rex' 'fill #city | Beograd' 'fill #description | Crni mesanac, crvena ogrlica.' 'mapclick' 'waitresp near_lat' 'click .seg__btn:has-text("Mačka")' 'waitresp species=cat' 'shot lost-map' 'errors' | node .claude/skills/run-sapko/driver.cjs
```

| command | what it does |
|---|---|
| `register` | Creates a fresh user `agent-<ts>@example.com` / `Test1234!agent` and ends logged in on `/`. Sets `${email}` and `${password}`. |
| `login <email> <password>` | Logs in through `/prijava`. |
| `nav <path>` | Opens `http://localhost:4200<path>` and waits for network idle. |
| `click <sel>` | Clicks the first match, then waits 250 ms for the zoneless re-render. |
| `fill <sel> \| <text>` | Fills a field. Trailing spaces are kept, so `fill #title \|    ` fills spaces only. |
| `select <sel> \| <value>` / `check <sel>` | Selects an option / ticks a checkbox. |
| `upload <sel> \| <n>` | Uploads n (1–6) generated coloured test PNGs. The photo picker selector is `input[type=file][multiple]`. |
| `mapclick [x y]` | Scrolls the Leaflet map into view and clicks at (x, y) inside it. Default is 200 120, central Belgrade. |
| `wait <sel>` / `waiturl <regex>` | Waits up to 15 s / 30 s. `waiturl` prints the URL. |
| `waitresp <substr>` | Finds a response whose URL contains `substr`, received since the previous command started. If there isn't one yet, waits up to 15 s. Prints the URL. |
| `set <name> <js>` | Evaluates JS in node with `url` in scope and stores the result as `${name}`. |
| `text <sel>` / `count <sel>` / `attr <sel> \| <name>` | Reads inner text (joined by ` \| `) / match count / an attribute. |
| `eval <js>` | Runs a JS expression in the page and prints it as JSON. |
| `shot <name>` / `fullshot <name>` | Viewport / full-page screenshot. |
| `sleep <ms>` / `errors` | Pause / print the console errors collected so far. |

Selectors are Playwright selectors: `:has-text()`, `>> nth=1` and so on. Lines starting with `#` are comments.

## Stop

PowerShell:

```powershell
foreach ($port in 4200, 8001) { Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -Confirm:$false } }
```

The background tasks then report `exit code 127`. That's expected after the kill.

## Run (human path)

`npm start` serves http://localhost:4200, and the API README starts the backend. Ctrl-C stops each one. This is useless headless: use the driver.

## Test

Build and test through the angular-cli MCP, as CLAUDE.md requires: `list_projects`, then `run_target` with `target: build` and `target: test`, `project: sapko`. The tests use Vitest, all in Node. One build warning is known: the `lost-found` component's styles exceed the 20 kB budget.

## Gotchas

- **`../sapko-api/.env` holds live Resend and Supabase keys.** Starting uvicorn without the empty overrides above can send real emails; creating a blood request notifies donors. Environment variables override `.env`. These are the same overrides `docker-compose.yml` uses.
- **The app is zoneless: the DOM updates a tick after a click.** Reading `src`/`aria-pressed` right after `click` returns the old value, and a gallery check falsely failed this way. The driver's `click`, `select` and `upload` wait 250 ms afterwards. In a custom Playwright script, add a short wait or use `expect.poll`.
- **`waitresp` after an action can miss the response.** The duplicate check (`/api/urgent?...near_lat=`) answers during `mapclick` itself, so a plain `page.waitForResponse` afterwards times out. The driver therefore records every response, and `waitresp` looks back to the start of the previous command first.
- **Leaflet needs layout before a click.** `mapclick` scrolls the map into view and waits 800 ms; clicking straight away can land before the map has laid out. A map click also calls `nominatim.openstreetmap.org`, an external service, to fill in the city.
- **`chromium-cli` doesn't exist on this machine**, and no Playwright browsers are downloaded. `playwright-core` with the system Chrome is the whole setup.
- **Test data stays in `../sapko-api/sapko.db`**, the local SQLite file, and photos in `../sapko-api/uploads`. Every `register` adds a user. Nothing is cleaned up.
- **Registering logs you straight in.** No email verification is needed locally, and posting works right away.
- **`fullshot` shows the sticky navbar in the middle of the page.** That's how Chrome stitches full-page captures, not a layout bug. Use `shot` (viewport) to check the header.
- **The photo upload shrinks images to JPEG in the browser, and the API stores them as `.webp`.** Compare thumbnail and main photo `src` values to each other, not to the uploaded filename.

## Troubleshooting

- **`page.waitForResponse: Timeout 15000ms exceeded`** right after `mapclick` or `click`: the response arrived during the previous command. Use the driver's `waitresp`, which looks back, rather than your own `waitForResponse`.
- **`fill` sent an empty string instead of spaces**: an older version of the driver trimmed whole lines. Current behaviour keeps trailing spaces for `fill` only.
- **Background server task "failed with exit code 127"** after the stop command: expected, because the process was killed.
