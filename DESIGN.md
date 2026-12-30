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

- **The working area is flat warm paper** (`.app-frame`, `#f7f4ee`); cards stay white on top of it. No washes, dots, lines or patterns. Printing turns it off.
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

---

# Design reference (sizes, tokens, components)

Measured from the source. The rules above say how to build; this says what exists. Tailwind spacing unit = 4px (`p-3` = 12px).

## 1. Stack

| Area | Used |
|---|---|
| Framework | React 19, TypeScript 7, Vite 8, React Router 7 (`basename="/app"`) |
| Styling | Tailwind 4 (`@tailwindcss/vite`), CSS variables in `src/index.css`, `class-variance-authority`, `clsx` + `tailwind-merge` (`cn`) |
| Primitives | Radix: avatar, checkbox, dialog, dropdown-menu, label, progress, select, separator, slot, toggle-group, tooltip |
| Components | befui copies in `src/components/ui`, app pieces in `src/components/shared` |
| Icons | own set, `components/ui/icons.tsx` (24px grid, default `size-4`) |
| Charts | hand-made SVG: `ui/charts.tsx` (Sparkline, BarChart, DonutChart), `pages/reports/charts.tsx` (ChartCard, BarList, GroupedBars), `shared/dashboard.tsx` (AreaChart, Ring). No chart library |
| Lint | oxlint |
| Backend | Django on :8000; Vite on :5173 proxies everything outside `/app` |

## 2. Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| background | `#ffffff` | `#0a0c10` | inputs, base |
| foreground | `#1f1a14` | `#e6e9ef` | text |
| card / popover | `#ffffff` | `#0f1218` | sheets, menus |
| primary | `#2563eb` | `#3b82f6` | actions, active menu |
| primary-foreground | `#ffffff` | `#0a0c10` | text on primary |
| secondary | `#f3eee3` | `#171b23` | hover, chips, tracks |
| muted | `#faf7f0` | `#11141b` | quiet fills |
| muted-foreground | `#6a6150` | `#8b94a5` | secondary text |
| accent / -foreground | `#eff6ff` / `#1d4ed8` | `#14213d` / `#93c5fd` | selected row |
| border / input | `#e6dfd0` / `#e0d8c8` | `#1f2430` / `#272d3a` | lines |
| ring | `#3b82f6` | `#3b82f6` | focus |
| destructive | `#e11d48` | `#f43f5e` | delete, rejected |
| success | `#047857` | `#10b981` | approved, online |
| warning | `#d97706` | `#f59e0b` | pending |
| info | `#2563eb` | `#60a5fa` | information |

Derived: `primary-soft` = primary 10%, `primary-ring` = primary 35%. Page paper (`.app-frame`): `#f7f4ee`; dark = 2.6% foreground mix with a faint primary glow top right.

Section colours (sidebar icons, page-heading tiles): Employees = primary, Joining & Leaving = violet-600, Attendance & Leave = success, Work & Approvals = warning, Admin = info, Reports = cyan-600, Support/other = pink-600. Avatar fallbacks: blue, emerald, violet, amber, rose, cyan at 15%, picked from a hash of the name.

## 3. Type

Families: **Outfit** (`font-sans`, all UI), **Caveat** (`font-hand`, greetings, empty states, notes), `font-mono` (JetBrains Mono, keys and shortcuts). `index.html` loads Outfit 100-900, Caveat 500/700 and JetBrains Mono 400/500.

| Size | Where |
|---|---|
| 10-10.5px | kbd, count pills, stamps |
| 11px | badges, table headers (uppercase, tracked), menu labels, chips |
| 12px `text-xs` | hints, errors, sublines |
| 13px | tables, menu items, labels, descriptions, breadcrumbs, small buttons |
| 13.5px | sidebar rows, sidebar user name |
| 14px `text-sm` | default control text, card titles |
| 15px | large buttons, login subtext |
| 16px | dialog titles, panel titles |
| 19px | "HRMS" wordmark |
| 20px `text-xl` | page `h1` (600) |
| 24 / 32px | KPI numbers (phone / `sm`+) |
| 30px `text-3xl` | login heading |

Headings: `h1` -0.025em, `h2` -0.02em, `h3` -0.01em, balanced wrapping. Tables, time and kbd use tabular numbers.

## 4. Radius, shadow, motion

| Class | px |
|---|---|
| `rounded-sm` | 6 |
| `rounded-md` (buttons, inputs) | 8 |
| `rounded-lg` (menus, toasts) | 10 |
| `rounded-xl` (cards, dialogs, sidebar rows) | 14 |
| `rounded-2xl` (panels, KPI cards, sidebar) | 16 |
| `rounded-full` | badges, avatars, pills |

Shadows: `--elev-1` (xs, sm), `--elev-2` (md), `--elev-3` (lg, xl). Card: `0 1px 2px /3%`.

Durations: fast 150ms, base 250ms, medium 500ms, slow 700ms, long 1000ms, spring 400ms. Easing: `--ease-out` `cubic-bezier(.22,1,.36,1)`, `--ease-spring` (`linear()`). Buttons press to 0.97. Menus and dialogs pop in and out. `prefers-reduced-motion` turns motion off.

## 5. App frame

```
.app-frame (h-dvh, flex, paper colour)
├── aside: floating sidebar (12px gap)
└── column
    ├── header.app-topbar  56px
    └── main.app-content   scrolls, padding 16px / 24px (sm+)
        └── max-w 1680px, centred: Breadcrumbs, then page
```

### Sidebar (`layout/AppSidebar.tsx`, `ui/sidebar.tsx`)

| Part | Value |
|---|---|
| Width open / rail | 256px / 60px, animated 250ms |
| Shell | margin 12px (not right), radius 16px, border, `bg-card/85`, backdrop blur XL, soft two-layer shadow |
| Visible from | 1024px; below it, a 256px slide-over from the left |
| Default | rail under 1440px wide; choice saved in `localStorage['sidebar-collapsed']` |
| Header | 64px: Aureole logo 40px high, "HRMS" 19px bold (app switcher if intranet apps exist), version chip 11px on the right |
| Menu area | padding 12px, 4px between rows, scrolls |
| Top row | 36px high, radius 14px, 13.5px medium, icon 18px, 10px gap, 12px side padding |
| Active top row | solid primary, white, semibold |
| Sub list | indented 22px with a left rule; rows 32px, radius 10px, 13px, icon 16px |
| Active sub row | primary 10% tint, primary text |
| Divider | 1px, 12px side margin |
| Count pill | 18px red (16px in sub rows), "99+" cap; rail shows an 8px dot |
| Rail | 36px square icons, tooltip on the right; clicking a group opens the sidebar |
| Footer | user card (radius 16px, avatar 40px with 12px green dot, name, role chip, clock), menu: Profile, Settings, Support, Download App, Logout; "Powered by BeForth" 11px |

Menu order: Dashboard, Employees, Joining & Leaving, Attendance & Leave, divider, Work & Approvals, Reports, Support & Tickets, divider, Admin. Items and permissions live in `src/nav.ts`; hidden if not permitted.

### Top bar

56px, padding 16px / 24px, gap 12px. No line at rest; line and shadow after 2px of scroll. Left: sidebar toggle (32px), search (36px, icon only on phone, 288px from `sm`, `⌘K` / `Ctrl K`). Right: add task, notifications, who's online, support, settings (36px icon buttons, 20px icons), 24px divider, avatar 32px (name from `xl`), logout. Below `md` these fold into the avatar menu.

Popups: search dialog 576px wide at 14% from top, 48px input, list up to 55vh; notifications menu 384px, list up to 384px; Who's Online is a right sheet, 448px.

### Page heading (`PageHeader`)

44px tinted icon tile (20px icon), `h1` 20px, description 13px, actions right, 20px below.

## 6. Controls

Density variables (`data-density`):

| | compact | default | comfortable |
|---|---|---|---|
| `--control-h` | 32 | 36 | 40 |
| `--control-h-sm` | 28 | 32 | 36 |
| `--control-h-lg` | 36 | 44 | 48 |

**Button.** Sizes: xs 28px, sm 32, md 36 (default), lg 44, icon 36, icon-sm 32. Padding 10 / 12 / 16 / 24px, icon 16px, gap 8px. Variants: primary, secondary, outline, ghost, destructive, link, soft, dark, glow, shine, brutal, raised, outlineGlow; `shape="pill"`. Behaviour: a label starting with a known verb gets an icon (Save, Delete, Export…); "Approve" turns green; ghost buttons are tinted by their `aria-label`/`title` verb; `loading` spins and disables.

**Inputs.** 36px, radius 8, 12px padding, 14px text; focus = ring-coloured border + 3px ring at 15%. Textarea min 80px. Password has show/hide and optional 4-bar meter. `Field` = label (13px medium, red `*`) + control + hint or error (12px), 6px gaps.

**Select.** Trigger as input; list max 288px, trigger width, radius 10. **Checkbox** 16px, radius 5. **Segmented** (all of them) 36px items in a white bordered track, radius 12, sliding solid-primary pill on the current one, grey on hover so it reads as clickable; icon + label where it helps (Settings). **FileInput** dashed drop area, default limit 10 MB.

## 7. Display

| Component | Size and style |
|---|---|
| Table | 13px; header 36px, 11px uppercase; cells 16px × 12px; row hover muted, selected accent; `stickyHead` from 1280px |
| Pagination | 32px buttons, sliding primary pill, at most 7 items with `…` |
| Badge | pill, 11px, 8 × 2px; default, outline, primary, success, warning, danger, info; optional 6px dot |
| Stamp | Approved / Rejected / Cancelled, 10.5px uppercase, rotated -2° |
| Card | radius 14, border; header/content 20px, title 14px semibold |
| Panel | radius 16; header 16 × 12px, title 16px, note chip, "View All" |
| StatCard | radius 16, padding 12 / 16px, tinted gradient, icon tile 36 / 44px, value 24 / 32px |
| StatGrid | 2 columns, then 2-5 at `xl`; gap 8 / 12px |
| KpiStrip | one frame, 2 / 3 / 4-5 columns, value 24px |
| Avatar | xs 24, sm 32, md 40, lg 56, xl 80 |
| Dialog | max 448px, padding 24, radius 14, black 40% overlay with 2px blur |
| Sheet | right or left, max 448px |
| PeekPanel | right, 480px, under the top bar; list pads to match from 1280px; ↑↓ / J K move, Esc closes |
| Dropdown | min 160px, items 13px |
| Tooltip | 12px, max 256px, dark; provider delay 150ms (100ms in the shell) |
| Toast | bottom right, 320px, 4s (6s with action), pauses on hover |
| Alert | 14px padding, 13px, info/success/warning/danger |
| EmptyState | dashed box, 48px vertical padding, 40px icon circle, Caveat 22px |
| Skeleton / Spinner | shimmer 1.6s / 16px ring, shown after 150ms |
| Progress | 6px bar |

## 8. Page layouts

**Home.** `@container` grid: 1 column, 2 at `@2xl`, 12 at `@6xl`; gap 16px. Chart panels 320px high.

**Desk hero** (`pages/home/desk-hero.css`, its own fixed colours). Wood gradient `#ecd9b8` → `#e2c9a0`, ink `#3a2e1a`, radius 16. Columns 72px / flex / 172px, gap 16, padding 18. Greeting 32px (42px wide), calendar 70px, buttons 34px high, sticky notes pink `#ffb8d4`, yellow `#ffe36e`, green `#b9efb2`, blue `#a9d8ff`, slightly rotated. Container under 1152px hides calendar and mug; under 480px notes stack and greeting is 28px.

**Forms** (`page-form.tsx`). Full width, radius 14, padding 20, `h1` 20px, ruled header and footer, buttons right.

**Reports.** `ReportRail` 240px card, sticky, shown from `@6xl`; filters, summary strip, table. `KpiStrip` items flex, so the last row never has a hole.

**Menu pages** (Reports, Settings). Cards with a tinted icon tile and a chevron; hover is `primary-soft`. Group colours for reports live in `pages/reports/reportLook.tsx`.

**Admin menu** holds people, access and logs only. Set-up pages (Geofencing, WiFi, Intranet Apps, Servers, Numbering) are Settings cards: keep their `nav.ts` entry with `hidden: true` for titles and breadcrumbs.

**Detail popups** (employee, form answer). `Dialog` with a ruled header and footer and a scrolling body, so the list keeps its search, page and scroll.

**What's new.** One column, 896 px wide, newest first, older versions on scroll. Full spec, with sizes and how to reuse it in another app: section 10.

**Login.** Two-tone backdrop with drifting 320px and 384px blurred circles. Card max 1152px, radius 24; from 1024px two panes 6:5 (animation left, form right). Form max 384px, inputs 44px.

**Print** (`print.css`). Menus hidden; `.rp-head`, `.rp-card`, `.rp-table` (10.5px, header repeats).

## 9. Breakpoints

`sm` 640, `md` 768 (top bar icons), `lg` 1024 (sidebar), `xl` 1280 (multi-column, sticky header, peek padding), 1440 (sidebar opens by default), content cap 1680. Container queries: `@md` 448, `@2xl` 672, `@4xl` 896, `@6xl` 1152.

## 10. What's New box (full spec, reusable)

The popup that tells people what changed, the small card that points to it, and the dot that says there is something unread. Written so another BeForth app (Marketing first) can build the same thing without opening this repo. Sizes were measured in the browser at 1280 px and 390 px.

### 10.1 Pieces

| Piece | File | Job |
|---|---|---|
| Box | `components/ui/update-brief.tsx` (befui `update-brief`) | `UpdateBriefDialog` (popup) and `UpdateBrief` (panel). Only draws; knows nothing about the server |
| Text helper | `components/ui/changelog.tsx` (befui) | `ChangelogText`: `code` between backticks, bold "Label:" at the start |
| Converter | `lib/releaseNotes.ts` | `toUpdate()` turns server HTML into the box's data; `releaseDates()` writes the date or span |
| Wiring | `components/WhatsNew.tsx` | Loading, paging, errors, corner card, read/unread |
| Entry point | version chip in `layout/AppSidebar.tsx` | Opens the box; carries the unread dot |

### 10.2 Anatomy

```
┌──────────────────────────────────────────────┐
│ What's new                                ✕  │  header, never scrolls
│ Newest first                                 │
├──────────────────────────────────────────────┤
│ v2.6.0              24 – 30 December 2026    │  version bar, sticks while you read it
│ A whole new look for the site (beta)         │  one-line summary
│                                              │
│ ▦ The new look (beta)                        │  section: icon + blue heading
│ ┌──────────────────────────────────────────┐ │
│ │ The one thing to know first.             │ │  note (optional), tinted
│ └──────────────────────────────────────────┘ │
│ • Search anything. One search box at the top │  point: bold start + plain words
│ • Live updates. The bell changes by itself   │
├──────────────────────────────────────────────┤
│ v2.5.2                    18 December 2026   │  next version, loaded on scroll
└──────────────────────────────────────────────┘
```

What to look at, in order: version, dates, blue headings, bold starts. A person who reads only the bold words must still get the news.

### 10.3 Sizes

| Part | Desktop | Phone (under 640) |
|---|---|---|
| Box width | 896 px (`max-w-4xl`) | screen minus 32 px |
| Box height | up to 704 px or 85% of the screen, whichever is smaller | same rule |
| Radius, border | 16 px, 1 px `border` | same |
| Header padding | 20 × 32 px | 16 × 20 px |
| Version bar padding | 20 top, 32 sides, 8 bottom | 20, 20, 8 |
| Text side padding | 32 px | 20 px |
| Between sections | 28 px | same |
| Heading to note or list | 12 px | same |
| Between points | 12 px | same |
| List indent | 20 px, plus 4 px before the text | same |
| Note padding, radius | 12 × 16 px, 10 px | same |
| Under each version | 32 px, then a 1 px line (none after the last) | same |
| Close button | 36 × 36 px, 20 px icon | same |
| Section icon | 20 px, 10 px gap to the heading | same |

### 10.4 Type (Outfit everywhere)

| Text | Size / line | Weight | Colour |
|---|---|---|---|
| "What's new" | 20 / 28 | 600, tracking -0.025em | `foreground` |
| "Newest first" | 14 / 20 | 400 | `muted-foreground` |
| Version | 24 / 32 | 600, tracking -0.025em | `foreground` |
| Date or span | 14 / 20 | 400 | `muted-foreground` |
| Summary | 16 / 24 | 400 | `muted-foreground` |
| Section heading | 16 / 24 | 600 | `primary` |
| Note | 15 / 24.4 | 400, bold start 600 | `foreground` |
| Point | 15 / 24.4 | 400 | `muted-foreground` |
| Bold start of a point | 15 / 24.4 | 600 | `foreground` |
| Code | 0.86em JetBrains Mono on `secondary` | 400 | inherits |

Sentence case. No uppercase headings, no emojis, no italics.

### 10.5 Colour

| Token | Used for | Light | Dark |
|---|---|---|---|
| `card` | box and sticky bar | `#ffffff` | `#0f1218` |
| `border` | outline, header line, line between versions | `#e6dfd0` | `#1f2430` |
| `foreground` | titles, version, bold starts | `#1f1a14` | `#e6e9ef` |
| `muted-foreground` | dates, summary, points; bullets at 60% | `#6a6150` | `#8b94a5` |
| `primary` | section headings and icons | `#2563eb` | `#3b82f6` |
| `primary` at 5% | note background | tint | tint |
| `secondary` | close button hover, code background | `#f3eee3` | `#171b23` |
| `ring` | keyboard focus | `#3b82f6` | `#3b82f6` |

One accent only, blue. No gradients, no coloured badge per kind of change, no left stripe on the note.

### 10.6 Behaviour

- **Opens** from the version chip or the corner card. **It never opens by itself.**
- **Closes** with the X, Esc or a click outside. Focus goes in on open and back on close (Radix Dialog).
- **Scrolls inside the box.** The header stays; each version bar sticks until the next one pushes it away.
- **Older versions** load 6 at a time, 200 px before the end. While more exist the last line reads "Loading older versions".
- **First load:** one 192 px skeleton block. **Error:** red `Alert` with the reason and a "Try again" button; versions already shown stay. **Nothing yet:** "No release notes yet."
- **Motion:** the popup scales from 97% with a fade, the card rises 10 px. The card stays still when the person asks for reduced motion.
- **Phone:** same layout, tighter padding, nothing scrolls sideways; wide tables scroll inside themselves.

### 10.7 Corner card and unread dot

- **Card:** 320 px wide (never wider than the screen minus 32), 16 px from the bottom right, padding 16, radius 14, `shadow-lg`, `z-20`, not printed. From top: badge "New in v2.6.0" (`info`) with a dismiss X, title 16/600, dates 12 px muted, up to 3 points at 13 px with a green tick, full-width small button "See all changes".
- **When:** once per browser, only for a big release (`x.y.0`), and not while the person still has to set their first password. It does not block the page.
- **Dot:** blue `StatusDot` on the version chip for every release until the box is opened, plus hidden text "(new, not read yet)" for screen readers.
- **Remembered in `localStorage`:** `hrms_whats_new_seen_<version>` and `hrms_whats_new_card_<version>`; keys of older versions are removed. Another app must use its own prefix (`mkt_…`).
- Changing the notes of a version people have already opened does **not** bring the dot back. Use a new version number for news everyone should see.

### 10.8 Dates

| Release | Heading in `CHANGELOG.md` | Shown |
|---|---|---|
| One day | `## v2.5.2 – 2026-12-18 · Title` | 18 December 2026 |
| Same month | `## v2.6.0 – 2026-12-24 to 2026-12-30 · Title` | 24 – 30 December 2026 |
| Two months | `… – 2026-11-28 to 2026-12-03 · …` | 28 November – 3 December 2026 |
| Two years | `… – 2026-12-28 to 2027-01-04 · …` | 28 December 2026 – 4 January 2027 |

Month in words, never `24/12/2026`. Several days of work on one thing is one entry with a span, not one entry a day.

### 10.9 Writing the notes

```md
## v2.6.0 – 2026-12-24 to 2026-12-30 · A whole new look for the site (beta)

### Who's Online
> **One thing to know first.** Optional, at most one per section.
- **See what people are doing.** It says "Creating a department", not only the page.
```

1. Say what the person can now do, not what was built. No file names, no "refactored".
2. One idea per point: a bold start of 2 to 6 words with a full stop, then one or two short sentences.
3. Name sections after places in the app (Leave, Reports). "Fixes" goes last.
4. Leave out hosting, build and developer changes.
5. If who can see it matters, say so ("superadmin only").
6. Separator is ` · ` before the title and ` – ` before the date; the seed command reads them.

### 10.10 Data

```ts
interface UpdateRelease { version: string; date: string; title?: string; sections: UpdateSection[] }
interface UpdateSection { icon?: ReactNode; title: string; note?: ReactNode; items?: { title: string; text?: string }[] }
```

HRMS path: `CHANGELOG.md` → `manage.py seed_versions` → `Version` table → `GET /api/app/whats-new/?offset=0` → `toUpdate()` → box. The API sends:

```json
{ "ok": true, "has_more": true, "versions": [
  { "version": "v2.6.0", "date_from": "2026-12-24", "date": "2026-12-30", "html": "<p class=\"wn-focus\">…</p><h4>…</h4><ul>…</ul>" } ] }
```

`date` is the last day; `date_from` is empty for a one-day release. The HTML is escaped on the server before the box shows it. Never pass text typed by users through this path.

### 10.11 Reuse it in another app (Marketing)

1. Copy `update-brief.tsx` and `changelog.tsx` **from this repo**: ours has small edits (896 px wide instead of 672, a `children` slot for loading and errors, safe list keys) that a fresh `befui add` would not have. They need `cn`, an `XIcon`, and Radix `Dialog`, `DialogContent` and `DialogTitle` next to them.
2. Marketing keeps components in `components/ui` at the root, not `src/`. The befui CLI writes to `src/`, so copy by hand there.
3. The colour tokens in 10.5 must exist. Marketing's `index.css` already has the same values.
4. Copy `releaseNotes.ts` only if that server also sends HTML. If it can send the data in 10.10, pass it straight in.
5. Use it:

```tsx
const [open, setOpen] = useState(false)

<button onClick={() => setOpen(true)}>v1.4.0</button>
<UpdateBriefDialog
  open={open}
  onOpenChange={setOpen}
  releases={releases}                        // newest first
  onMore={hasMore ? loadOlder : undefined}   // leave out when there are no more
/>
```

6. Change the `localStorage` prefix (10.7).
7. No React on the page? befui has the same box as `<bef-update-brief>` and `<bef-update-brief-dialog>`.

### 10.12 Check before shipping

- [ ] 390, 768 and 1280 px: nothing scrolls sideways, header and version bar stay put
- [ ] A span and a single date both read correctly
- [ ] Scroll to the very first version: every one loads, none says "Invalid Date"
- [ ] Turn the network off: the error and "Try again" show, and retry works
- [ ] Tab, Esc and focus ring work; focus returns to the version chip
- [ ] The dot goes away after opening, the card does not come back
- [ ] The notes list every change users will notice since the last release

### 10.13 Do not

- Bring back the wide two-pane layout with a version list on the left (removed 2026-12-30: too big, too much text at once).
- Open the box by itself, or block the page with it.
- Put each version in its own bordered card, or add a coloured tag to every line.
