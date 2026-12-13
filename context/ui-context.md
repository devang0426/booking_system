# UI Context

The app is called **Admit One**.

## Theme

**Ticket stub, on paper.** Light theme only.

- **Background:** warm off-white paper, with ink-black text.
- **Accent:** a single bold coral, used for actions and highlights.
- **Event cards** look like real ticket stubs. A main body holds the event
  details. A perforated edge with two half-circle notches separates it from
  a stub that holds the price, seats left and the **Book** button.
- **Status** is shown with rubber-stamp style labels, set a little crooked:
  SOLD OUT, STARTED, CANCELLED, CONFIRMED.
- The feel is printed and tactile: flat paper, thin rules, small shadows.
  No glassmorphism, no gradients and no neon.

## Colors

Tokens are defined in `frontend/src/styles/globals.css` inside Tailwind 4's
`@theme`, so each one becomes a utility: `bg-paper`, `text-ink`,
`border-line` and so on. Components use only these, never raw hex.

| Role | Token | Value | Use |
| ---- | ----- | ----- | --- |
| Page background | `--color-paper` | `#F7F3EC` | `body` |
| Card surface | `--color-paper-raised` | `#FFFDF8` | Ticket cards, dialogs, nav |
| Sunken surface | `--color-paper-sunken` | `#EFE9DE` | Inputs, filter bar, table stripes |
| Primary text | `--color-ink` | `#1A1A1A` | Headings, body, strong borders |
| Muted text | `--color-ink-muted` | `#5C5650` | Venue, dates, helper text |
| Faint text | `--color-ink-faint` | `#8A837A` | Placeholders and disabled text only |
| Border | `--color-line` | `#DDD5C7` | Card edges, dividers, perforation |
| Accent | `--color-coral` | `#FF5A36` | Primary button fill, focus fill, highlights |
| Accent text | `--color-coral-ink` | `#C2381A` | Coral **text** and links on paper (AA contrast) |
| Success | `--color-success` | `#2F7D4F` | CONFIRMED stamp, success toasts |
| Success soft | `--color-success-soft` | `#DCEFE2` | Its background |
| Danger | `--color-danger` | `#C0352B` | Errors, delete, CANCELLED and SOLD OUT stamps |
| Danger soft | `--color-danger-soft` | `#F8DEDA` | Error banner background |
| Warning | `--color-warning` | `#A86A00` | "Only 8 left" |
| Warning soft | `--color-warning-soft` | `#F6E7C4` | Its background |

**Category chips** each use a soft background with strong text:

| Category | Text | Background | Tokens |
| -------- | ---- | ---------- | ------ |
| Concert | `#C2381A` | `#FFE3DA` | `text-concert`, `bg-concert-soft` |
| Conference | `#2F5DA8` | `#DDE7F7` | `text-conference`, `bg-conference-soft` |
| Sports | `#2F7D4F` | `#DCEFE2` | `text-sports`, `bg-sports-soft` |
| Theatre | `#7A3E9D` | `#EDE0F5` | `text-theatre`, `bg-theatre-soft` |

**Contrast rule:**
- Text on coral is always ink (`#1A1A1A`), never white, because white on
  coral fails AA.
- Coral used as text on paper is always `coral-ink`.

## Typography

Fonts are self-hosted with Fontsource, so there are no requests to Google.

| Role | Font | Token | Use |
| ---- | ---- | ----- | --- |
| Display | Big Shoulders Display (700–800) | `--font-display` | Logo, page titles, event names on cards. Uppercase for logo and stamps |
| UI text | Instrument Sans (variable) | `--font-sans` | Everything else |
| Numbers | JetBrains Mono (500) | `--font-mono` | Prices, event codes, seat counts, booking IDs: the printed-ticket feel |

**Type scale (mobile, then `md:`):**

| Style | Classes |
| ----- | ------- |
| Page title | `font-display text-4xl md:text-5xl font-extrabold tracking-tight` |
| Card title | `font-display text-2xl font-bold leading-tight` |
| Section label | `text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted` |
| Body | `text-[15px] leading-6` |
| Small or meta | `text-sm text-ink-muted` |
| Price | `font-mono text-xl font-medium` |

## Spacing

- Use Tailwind's 4px scale.
- Page padding: `px-4 md:px-8`. Content is at most `max-w-6xl mx-auto`.
- Gap between cards: `gap-5`. Card padding: `p-5`.
- Stack form fields with `space-y-4`.

## Border Radius

| Context | Class |
| ------- | ----- |
| Inputs, buttons, chips | `rounded-md` (6px) |
| Ticket cards, panels | `rounded-lg` (10px), plus the notches |
| Dialogs | `rounded-xl` (14px) |
| Stamps | `rounded-sm` |

## Elevation

- **Cards:** `border border-line`, plus
  `shadow-[0_1px_0_var(--color-line),0_12px_24px_-16px_rgb(26_26_26/0.25)]`.
- **On hover:** `-translate-y-0.5` and a slightly deeper shadow, over
  150ms.
- **Dialogs:** a paper-raised panel over `bg-ink/40`, with no blur.

## Component Library

These are our own small components in `src/components/ui/`, built on
radix-ui where behavior is hard (Dialog, Select, Popover). Don't use
shadcn's generator; write them by hand to these specs.

### Button

- Height `h-11`, padding `px-5`, `rounded-md`, `font-semibold`.
- Four variants:
  - `primary`: `bg-coral text-ink`. On hover it darkens 6%. It's the main
    action on the page.
  - `secondary`: `bg-paper-raised border border-ink text-ink`.
  - `ghost`: text only, with a `bg-paper-sunken` hover.
  - `danger`: `bg-danger text-paper-raised`, for Delete and Cancel booking.
- When disabled: `opacity-50 cursor-not-allowed`, with a `title` saying why
  ("Sold out", "Event has started").
- The loading state shows a spinner plus a label like "Booking…".

### Input and Select

- `h-11 rounded-md bg-paper-sunken border border-line px-3`.
- Focus: `border-ink`, plus a ring.
- A label always sits above the field (`text-sm font-medium`).
- An error shows below the field in `text-danger text-sm`, and the input
  gets `border-danger`.

### Focus ring

- Use `focus-visible:outline-2 outline-offset-2 outline-ink` everywhere.
- Never remove the outline without replacing it.

### Ticket card (`EventCard`)

- **Body** (left, or top on mobile):
  - category chip
  - event name in display font
  - venue with a MapPin icon
  - date and time with a Calendar icon
  - event code in mono, small, `text-ink-faint`
- **Perforation:** a dashed `border-line` rule. Two 16px half-circle
  notches are cut with a CSS radial-gradient mask. The rule is vertical on
  `md:` and up, and horizontal below that.
- **Stub** (right, or bottom on mobile):
  - price in mono
  - seats left ("42 left", warning style when there are 10 or fewer)
  - the **Book** button
- **States:**
  - available
  - few left (warning chip)
  - sold out (SOLD OUT stamp; the button is disabled with the label "Sold
    out")
  - started (STARTED stamp; the button is disabled)

### Stamp (`Stamp`)

- `font-display uppercase tracking-widest text-sm border-2 px-2 py-0.5
  rounded-sm -rotate-6`, in the status color, slightly transparent.

### Ticket stepper (in `BookDialog`)

- A minus button, a number shown in mono, and a plus button.
- The range is from 1 to the seats available. A button is disabled at its
  limit.
- A live total below it: "2 × ₹1,499 = ₹2,998".

### Toasts

- Use `sonner`, at the bottom-center on mobile and top-right on desktop.
- Success toasts are short ("2 tickets booked"). An error toast shows the
  server's `message`.

### Empty, loading and error states

- **Loading:** skeleton ticket cards (`animate-pulse bg-paper-sunken`).
- **Empty:** a faint ticket outline, one line of text and one action, e.g.
  "No events match these filters" with a **Clear filters** button.
- **Error:** a `bg-danger-soft` panel with the message and a **Try again**
  button.

## Layout Patterns

- **NavBar** sits at the top, `bg-paper-raised border-b border-line`,
  `h-16`.
  - On the left, the "ADMIT ONE" wordmark in display font with a small
    ticket icon.
  - Links: Events, My Bookings, and Admin (only for admins).
  - On the right: the user's name and a Log out button.
  - On mobile the links move into a menu button.
- **Auth pages** (`/login`, `/register`):
  - Two columns on `md:` and up. On the left, a large display headline
    ("Your next night out starts here.") over a big decorative ticket. On
    the right, the form card.
  - On mobile it is a single column with the form first.
- **Events page** (`/`):
  - A page title and a count ("24 upcoming events").
  - A filter bar: a name search, venue, category chips, date from and to,
    and price min and max.
  - On mobile, the filters fold into a **Filters** button that opens a
    sheet.
  - The ticket card grid has 1 column, 2 on `md:` and up, and 3 on `xl:`.
  - Filters stay in the URL query, so a filtered view can be shared.
- **Book dialog:**
  - A centered dialog with a mini ticket summary on top, then the stepper,
    the total, and a **Confirm booking** button.
  - On mobile it appears as a full-width bottom sheet.
- **My Bookings** (`/bookings`):
  - A list of horizontal booking stubs. Each shows the event name and date,
    the ticket count, the total, when it was booked, and a status stamp.
  - **Cancel** appears only when the server says `canCancel`, and it asks
    for confirmation first.
- **Admin** (`/admin/events`):
  - A **New event** button.
  - A dense list of events: a table on `md:` and up, cards on mobile. Each
    row has Edit, Add seats and Delete.
  - Each action opens a dialog. Delete asks for confirmation and shows the
    server's reason when it is refused.

## Motion

The library is **Motion** (`motion`, imported from `motion/react`). There
is no GSAP and no smooth-scroll library, so the page keeps the browser's
own scrolling.

**Rules:**
- Motion explains a change: something appeared, moved, was removed, or
  changed state. There is no animation just for decoration.
- `App.tsx` wraps everything in `<MotionConfig reducedMotion="user">`.
  With the OS "reduce motion" setting on, movement is dropped and only
  fades are kept.
- Shared transitions live in `src/lib/motion.ts`, so every animation
  feels the same:
  - `spring = { type: 'spring', stiffness: 380, damping: 32 }` for
    layout moves.
  - `fade = { duration: 0.18, ease: 'easeOut' }` for opacity.
  - `stagger = 0.04s` between cards.
- Animate only `transform` and `opacity`. Never animate `width`,
  `height` or `top`; use `layout` instead.
- Hover lift on cards stays plain CSS (`transition-transform`). It's
  cheaper, and needs no JavaScript.
- No looping animations, except spinners.

**Where it is used:**

| Place | Animation |
| ----- | --------- |
| Events grid, first load | Cards fade up 8px with a stagger |
| Events grid, filter change | `layout` + `AnimatePresence`: remaining cards slide into place, removed cards fade out |
| Book, Cancel and admin dialogs | Backdrop fades, and the panel scales from 0.96 to 1 and fades in. A bottom sheet on mobile slides up |
| Booking success | The stepper total ticks to the new value, and a toast appears |
| Cancel booking | The CANCELLED stamp lands: scale from 1.4 to 1 and rotate to -6°, once |
| Auth pages | The decorative ticket drifts in once on load |
| Page change | The content fades in (`fade`). No slide, so it stays quick |

## Icons

- Use lucide-react, stroke icons only.
- `h-4 w-4` inline with text, `h-5 w-5` in buttons and nav.
- Common icons: Ticket, MapPin, Calendar, Search, SlidersHorizontal, Plus,
  Minus, Pencil, Trash2, LogOut, Armchair (seats).

## Formatting

- **Price:** `₹1,499`, with paise shown only when they aren't zero
  (`₹1,499.50`). Use `Intl.NumberFormat('en-IN')`.
- **Date:** `Sat, 20 Dec · 7:30 PM`, in the user's local time zone. Use
  `Intl.DateTimeFormat('en-IN')`.
- **Seats:** `42 left`, `Only 8 left`, `Sold out`.

## Voice

- Short, plain and friendly. Talk to the user as "you".
- Buttons say what happens: "Book 2 tickets", "Cancel booking", "Add
  seats".
- Errors say what went wrong and what to do: "Only 3 seats left. Choose 3
  or fewer."
