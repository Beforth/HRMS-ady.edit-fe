# HRMS front end (React)

The React front end for the HRMS. The Django project (`HRMS-ady.edit`) stays the backend: this app talks to it through a
session-cookie JSON API under `/api/app/`. There is one login, one cookie and one address, the same as the old HTML site.

- **Stack:** React 19, TypeScript, Vite, Tailwind 4, react-router (served under `/app`), Radix UI.
- **Components:** copied in from [befui](https://github.com/RandomKid24/befui) (`src/components/ui`), plus shared pieces of our own (`src/components/shared`).
- **Backend API:** documented in the Django repo, `docs/SPA_API.md`.

## Run it (development)

1. Start the Django backend (it listens on `http://localhost:8000`).
2. In this folder:
   ```bash
   npm install        # once
   npm run dev
   ```
3. Open <http://localhost:5173/app/>.

Everything outside `/app/` (the old pages, `/api/`, `/static/`, `/media/`, websockets) is passed to Django by the Vite dev
server, so the browser sees one address and one login cookie, exactly like production. For a backend on another address:

```bash
DJANGO_URL=http://host:port npm run dev
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 5173 with hot reload and the Django proxy. |
| `npm run build` | Type-checks (`tsc -b`) and builds into `dist/`. |
| `npm run preview` | Serves the built `dist/` locally. |
| `npm run lint` | Runs oxlint. |

## Build and deploy

`npm run build` writes a static site to `dist/` (every address starts with `/app/`). Django serves it: the folder named by the
`SPA_DIST_DIR` setting (default `frontend_dist/` in the Django project) is mounted at `/app/`. Hashed files under `assets/` are
cached for a year, `index.html` is never cached, and any `/app/...` address without a file behind it gets `index.html`, so a deep
link such as `/app/leave/5` opens directly. No separate web server is needed.

## How it fits together

- **`src/lib/api.ts`** is the only place that calls Django. It sends the session cookie and the CSRF header, and throws an
  `ApiError` with the server's message, so pages just `await api('/api/app/...')` and show `error.message`.
- **`src/auth/AuthProvider.tsx`** holds who is signed in. `can('module.action')` mirrors the server's role and permission check
  (super admins pass everything). The server still enforces every rule; the front end only hides what a person cannot use.
- **`src/nav.ts`** is the sidebar: each link lists the permission codes that show it. Breadcrumbs, the page icon and the browser
  tab title are derived from it, so a new page needs no extra code for them. `PERM` there is the one list of codes per page.
- **`src/App.tsx`** holds the routes. A route is wrapped in `<Guard any={[...]}>` or `<Guard superOnly>`; a person without
  access sees a "no permission" page.
- **Real time:** notifications and "who is online" use the websocket and heartbeat that Django already provides (`src/lib/realtime.ts`, `src/lib/presence.ts`).
- Links and `navigate()` use paths **without** `/app` (the router already adds it): `to="/employees"`, never `to="/app/employees"`.

## What is in it

| Area | Pages |
|---|---|
| Home | Dashboard, global search, notifications, who is online |
| Employees | Employees (list, add / edit, import, export), Departments (table and hierarchy), Designations, People Mapping, Assets |
| Joining & Leaving | Onboarding submissions and policies (rich-text editor), Job openings, Applicants, Resignations |
| Attendance & Leave | Check in / out, attendance records, web portal records, bulk mark, summary, Leave (requests, apply, balances, dashboard, settings), Holidays, Holiday years, Weekly offs |
| Work & Approvals | DSR (log, history, tracker), Forms and responses, Workflows, Approval templates and mapping |
| Reports | Registry of reports with clickable counts and detail drawers, Attendance register, DSR report, Employee reports |
| Support | Tickets |
| Admin | Settings (company, HR, companies, resignation, email, backup), Geofencing, WiFi access, Email templates, Intranet apps, Servers, Roles, Permissions, User roles, Pending requests, Numbering series, Audit and attendance logs |
| Public | Job board and apply form (`/jobs`), onboarding form (`/join/:token`), login |

A few actions still use the old Django addresses on purpose, because they are plain file downloads or redirects: the database
backup file, intranet app launch, and some exports.

## Folder map

```
src/
  App.tsx            routes and guards
  nav.ts             sidebar, permission codes, breadcrumbs
  layout/            app frame, sidebar, breadcrumbs
  auth/              sign-in state, first-time password
  lib/               api client, formatting, realtime, small hooks
  components/
    ui/              befui components (button, table, dialog, hierarchy, ...)
    shared/          our reusable pieces (KpiStrip, PeekPanel, RichTextEditor, usePager, FileInput, ...)
    page-form.tsx    the full-width add / edit form frame
  pages/<area>/      one folder per area, one file per screen
public/              static files
```

## Rules for new work

- **Read `DESIGN.md` first.** It lists the layout, width and component rules, each one written after the opposite went wrong once.
- **Reuse before building.** Look in `components/shared` and `components/ui` (and the befui catalog) before making a card, tree, picker or table.
  Add a missing befui component with `npx github:RandomKid24/befui add <name>`; never retype its code. Icons come from `@/components/ui/icons`.
- Style with theme tokens (`bg-primary`, `text-muted-foreground`, `border`); do not hard-code colours.
- Do not put a folder named `logs` under `src/` (Tailwind 4 skips it). The audit page lives in `pages/audit/`.

### Adding a page

1. Read the old page: its view, template and permission codes.
2. Build its JSON endpoint in Django under `/api/app/` with the same permission check and audit as the old view, and tests.
3. Build the screen in `src/pages/<area>/`, add the route (with a `Guard`) in `src/App.tsx`, and add the sidebar entry in `src/nav.ts`.
4. Compare it with the old page side by side, at phone, laptop and wide-monitor widths, before calling it done.
