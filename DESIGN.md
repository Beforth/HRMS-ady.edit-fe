# Design rules for the React front end

The rules this app follows so pages look the same everywhere. Read it before adding or restyling a page. Each rule exists because the opposite shipped once and was a bug.

## Layout and width

- **No centred islands.** Every page starts at the left edge and fills the content width, like the list pages: add/edit forms (`components/page-form.tsx` is full width), Profile, Submit Resignation, Log DSR, Add Employee. Do not wrap a page in `max-w-*` + `mx-auto`, and do not give a form card its own `max-w-*`. Only real popups (`Dialog` / `Sheet`) and the login and "Nothing here" screens are narrow and centred. A page with a side column (Edit Department) lets the form take the whole width when the side column is not shown. (The bug: the role form, Add Holiday Year, Profile and the like sat in the middle of a wide screen with empty space both sides while every list page started at the left. The old rule, "centre small pages with `Narrow`", is withdrawn; `Narrow` is deleted.)
- Never centre the card and leave the heading at the left, or the other way round. Look at a sibling page before choosing.
- **Breadcrumbs come from the sidebar.** `AppLayout` draws them above every page from `NAV` (`breadcrumbsForPath` in `nav.ts`). A new page needs no code: put it in `NAV` and its trail appears; `/new`, `/:id/edit` and `/:id` become New, Edit and Details. Do not hand-write a trail inside a page.
- **Trees** (departments, anything parent and child) use `components/ui/hierarchy.tsx`, the befui `Hierarchy`. Build nested `nodes` from the API list; do not hand-draw indented rows.
- Wide pages (lists, dashboards, reports) use the full width of the content area. The app already caps and centres the whole content at 1680 px in `AppLayout`.
- Multi-column page layouts switch at `xl:` (1280), not `lg:`, because the sidebar takes 240-256 px.
- Grid children can shrink: the global `.grid > * { min-width: 0 }` is in `index.css`. Do not undo it.
- Check every new page at 390, 768, 1024, 1440 and 1920 px. Nothing may scroll sideways; nothing may sit in one corner.

## Pieces

- Build from `components/shared` and `components/ui`. No hand-made KPI cards, "N selected" bars, collapsible boxes, trees or tooltips on a page (see `components/shared/README.md`).
- **Files are chosen with `FileInput` / `FilesInput`** (`components/shared/FileInput.tsx`), never a bare `<input type="file">` (the browser's grey "Browse… No file selected" box). It takes drag and drop, checks size and type in the browser before anything is uploaded, lists the chosen file with a remove button, and shows the reason in red when a file is turned away. Set `maxMB` and `accept` to what the server really allows.
- **Notifications say what they are about.** Each type has a coloured icon and a short label in `lib/notificationMeta.ts` (green = good news, red = rejected or alert, amber = needs your action, blue = information). A new notification type needs a line there.
- Tooltips: custom `Tooltip` only; icon-only buttons need `aria-label`.
- Icons come from `components/ui/icons.tsx`; add new ones there.

## Colour and look

- **The working area is not plain white.** `.app-content` (index.css) has a faint grey tint with two soft colour washes in the top corners; cards stay white on top of it. No dots, lines or patterns. Printing turns it off.
- Use the design tokens (`primary`, `success`, `warning`, `info`, `destructive`, `muted`, `border`, `card`), never raw hex in pages. Action icons are coloured by meaning (approve green, reject red).
- Do not add decoration for its own sake: no dotted or pattern backgrounds, no filler badges or pills that say nothing, no "secure / powered by" slogans.
- Words are plain and short ("Check in", not "Initiate attendance workflow").

## Printing

- Reports print like the classic site: use `PrintHead`, give the card `rp-card` and the table `rp-table`, hide filters and charts with `print:hidden`. The page is A4; landscape when the report has more than 7 columns. See `src/print.css`.

## Long lists

- Any list that can pass 25 rows is paged. Server data: the page's `per_page`/`page` query with `Pagination` and a rows-per-page box (see Employees, DSR History). A list already in the browser (reports): `usePager` from `components/shared`. Never print or show a silent "first 200" cut-off.

## Speed

- A page should not wait on something it does not show. Do not fetch counts or charts a page does not display (Audit Logs lost its charts for this reason).
- Prefer one request per screen. The bell, sidebar counts and Who's Online use the shared socket in `lib/realtime.ts` instead of polling.

## Sign-in page

- Light colours only. Animation (the `.lottie`) on the left, form on the right, Aureole logo and "HRMS" at the top.

## Small things every page gets for free
- The tab title comes from the sidebar label (`titleForPath` in `nav.ts`); a new page under an existing menu link needs nothing, a new menu link gets its title from its label.
- A broken page shows the crash screen (`ErrorBoundary` in `AppLayout`); don't wrap pages yourself.
- Long list tables: `<Table stickyHead>` keeps the column names at the top on wide screens. Use it only for tables that fit the screen (not wide reports).
- Never handle a 401 in a page: `api()` already sends the person to sign in and back.

## Side panel for list rows
- A list that needs a quick look or a decision per row opens it in `PeekPanel` (Up/Down move rows, Esc closes) instead of a pop-up or a new page, so filters, page and scroll stay. Keep the open row's id in component state (not in the address: the list reloads when the address changes).
- Put the body in one component that both the full page and the panel use (see `LeaveReview`), so the two never differ.
- A wide filter row on such a page gets the class `peek-narrow` (two columns while the panel is open). Sticky headers switch off while it is open so the table can scroll sideways.

## Floating menu
- The menu floats (rounded, gap around it) and the active top-level page is a solid primary pill; the active page inside an opened group is only a light tint with primary text (a solid pill hid the section-coloured icon); the top bar has no line. The page colour comes from `.app-frame`, so don't give a page or the frame its own background colour.

## Small screens
- Screen-width breakpoints (`md:`, `xl:`) ignore the menu. For a page with many side-by-side widgets, wrap it in `@container` and use `@2xl:` / `@6xl:` (see `pages/Home.tsx`) so the layout follows the room the page really has.
- The menu starts as the icon rail under 1440px wide and remembers the choice.
- Check a new page at 1280x720 and 1366x768, menu open and closed.

## The Desk (the look)
- Warm paper behind, white sheets (cards) on top, handwriting only for greetings, empty states and sticky notes (`font-hand`). Don't use handwriting for labels, headings or table text.
- Approval outcomes (Approved, Rejected, Cancelled) are stamps: use `OutcomeBadge` for any status that can end that way; plain statuses use `Badge`.
- Don't add textures, dots or patterns to the paper; it is a flat warm colour on purpose.
- Colours: use the tokens (`border`, `muted`, `muted-foreground`, `foreground`); they are already warm. Don't hardcode cool greys (slate/gray) on a page.

## Reports (what a report page gives)
- A report page has the report list down the left (`ReportRail`, wide screens only), filters on top, a summary strip, then the table. The strip is `KpiStrip` when the report sends `kpis`, otherwise the generic `ReportVisuals` charts.
- A number that counts days or records is a coloured button (the column's `focus`); click it and the drawer opens on just those rows. Clicking the row opens the whole month. The drawer has its own tiles; click one to switch, "Show every day" to clear.
- Wide grids (the Monthly register) keep the name and row labels fixed on the left (`sticky left-*` with a solid background), put the month totals under the name so they are never off screen, and shade weekly offs and holidays.

## Links inside the app
- The router already lives under `/app`. `<Link to>` and `navigate()` take paths WITHOUT it: `/reports`, never `/app/reports` (that opens `/app/app/reports` and shows "Nothing here"). A plain `<a href="/app/...">` from backend text is fine; the click handler in `AppLayout` fixes it. An address that comes from the backend and goes into `<Link>` must have `/app` stripped first.
- The page colour (`.app-frame`) is one flat warm colour, `#f7f4ee`. No gradients or washes on it; cards are white on top.
