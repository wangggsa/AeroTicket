# AeroTiket — Design System Specification

**Apple-Inspired Hybrid Design × Professional Airline Booking × Enterprise Operations**

Light Mode Only.

---

## 1. Brand Identity
- **Product Name:** AeroTiket
- **Personality:** Premium, trustworthy, modern, precise, calm, intuitive, aviation-focused.
- **Purple Usage:** Strategic only — primary actions, active navigation, selected states, and brand accents. Neutral surfaces dominate.

---

## 2. Color Tokens

| Token | Hex | Usage |
|---|---|---|
| `background` | `#F7F8FA` | Main page canvas |
| `surface` | `#FFFFFF` | Cards, forms, dialogs, tables |
| `primary` | `#7651C8` | Primary buttons, active nav, selected seats |
| `primary-hover` | `#6341B0` | Primary hover state |
| `primary-soft` | `#F3EFFB` | Subtle purple tint for highlights |
| `foreground` | `#191B23` | Primary headings & body text |
| `secondary` | `#667085` | Supporting text, captions, labels |
| `border` | `#E5E7EB` | Subtle dividers & card borders |
| `table-header` | `#F5F7FA` | Table `<thead>` background |
| `success` | `#16845B` | Confirmed, paid, completed |
| `warning` | `#B7791F` | Pending, delayed |
| `error` | `#D92D20` | Rejected, cancelled, destructive |
| `info` | `#1570EF` | Scheduled, approved |

---

## 3. Typography
- **Font Family:** `Inter`, system-ui, -apple-system, sans-serif.
- **Tabular Numerals (`.tabular-nums`):** Mandatory for prices, flight numbers, booking codes, dates/times, quantities, and KPI statistics.
- **Hierarchy:**
  - Display: `36px–48px`, `font-bold`, `tracking-tight`
  - Page Heading (`h1`): `28px–32px`, `font-bold`, `tracking-tight`
  - Section Heading (`h2`): `18px–20px`, `font-semibold`
  - Body: `14px–16px`, `leading-relaxed`
  - Caption / Label: `12px–13px`, `font-medium`

---

## 4. Layout, Spacing & Radius
- **Base Unit:** `8px` grid (`gap-4` = 16px, `gap-6` = 24px, `p-5` = 20px, `p-6` = 24px).
- **Border Radius:** `8px` (`rounded-lg`) for cards, inputs, buttons, and dialogs; `9999px` (`rounded-full`) for status badges.
- **Max Content Width:** `1280px` (`max-w-7xl mx-auto`).
- **Breakpoints:** Mobile `390px`, Tablet `768px`, Laptop `1280px`, Desktop `1440px`.

---

## 5. Components & Patterns
- **Buttons:** `primary`, `secondary`, `outline`, `ghost`, `destructive`. Sizes: `sm` (`32px`), `md` (`40px`), `lg` (`44px` — minimum tap target for primary actions).
- **Inputs & Selects:** `h-11` (`44px`), `rounded-lg`, `border-border`, `focus-visible:ring-2 focus-visible:ring-primary`.
- **Tabs:** Underline tabs (`border-b-2 border-primary text-primary`) with `overflow-x-auto` on mobile.
- **Status Badges:** Semantic `success`, `warning`, `error`, `info`, `neutral`, `primary`.
- **Tables:** `bg-[#F5F7FA]` header, `divide-y divide-border`, wrapped in `overflow-x-auto`.
- **Dialogs:** Accessible modal with focus trap, Escape/backdrop close, and explicit confirmation for destructive or status-changing actions.
- **States:** `LoadingSkeleton`, `ErrorState` (with retry), `EmptyState`, and `Alert` for feedback.
- **KPI Cards:** Flexible width/wrapping (`break-words`, responsive font sizing, `tabular-nums`) so large currency values never clip or overflow.
- **Focus & Motion:** `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2`; respect `prefers-reduced-motion`.
