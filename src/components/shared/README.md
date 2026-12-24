# components/shared

Pieces that more than one page needs. **Before you build a card, tile, tree or similar on a page, look here first; if it is missing, add it here, not on the page.**

| Piece | Use it for |
|---|---|
| `StatGrid` + `AutoStat` | The KPI cards at the top of a page. `<AutoStat label="Pending leaves" value={7} tip="Waiting for someone to approve" />` picks icon and colour from the label. |
| `StatCard` | A KPI card where you choose the icon / colour / trend line yourself. |
| `Panel` | A titled white block with an optional note chip and "View All" link. |
| `BulkBar` | "N selected" bar above a table, with the page's actions inside. |
| `Disclosure` | A card that opens/closes ("How it works", rarely needed details). |
| `Row`, `DateChip`, `Ring`, `AreaChart`, `Empty` | Dashboard building blocks (list row, calendar chip, % ring, area chart, empty note). |
| `PrintHead` | The printed header and "Prepared by / Approved by" lines of a report. Pair with `src/print.css` and the `rp-card` / `rp-table` classes. |

Basics (buttons, inputs, dialogs, tables, tooltips …) live in `components/ui`. Tooltips: put `title="…"` on a `Button` / `Badge`, or `aria-label` on an icon-only button, and the custom tooltip shows; never rely on the browser's own.

**Rule: no hand-built cards, KPI tiles, selected-bars or collapsible boxes on a page.** If the shared one is not enough, change it here so every page gets the improvement.
| `FileInput`, `FilesInput` | Every file upload. Drag and drop, size and type checked before upload, chosen file listed with Remove. |
| `KpiStrip` | Many small numbers in one frame with thin rules between them (a report's summary line). Each has a label, a tone colour and an optional hint. Use `StatGrid` + `AutoStat` for a few headline numbers instead. |
| `PeekPanel` | A panel on the right that shows one list row beside the list (Up/Down move rows, Esc closes). Pair with a body component shared with the full page. |
| `Stamp`, `OutcomeBadge` | Approved / Rejected / Cancelled as a rubber stamp. Use `OutcomeBadge` for any approval status; other statuses fall back to `Badge`. |
| `RichTextEditor` | Box with a formatting toolbar (headings, bold, italic, underline, lists, indent). `html` is read once, `onChange(html, text)`. The server cleans the HTML on save. Used by Onboarding policies. |

Trees (departments and the like) use `Hierarchy` from `components/ui/hierarchy` (copied from befui `planning/hierarchy`): nested `nodes`, search, expand all, roll-up numbers, hover actions, keyboard.
