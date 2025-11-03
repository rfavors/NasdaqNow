# NASDAQ Now Trading Platform - Design Guidelines

## Core Design Principles
1. **Clarity Over Decoration** - Every element serves a functional purpose
2. **Hierarchy Through Size & Weight** - Data importance is immediately clear
3. **Consistent Information Density** - Similar data types use consistent layouts
4. **Progressive Disclosure** - Advanced features available but not overwhelming
5. **Trust Through Transparency** - Clear states, confirmations, and disclaimers

---

## Typography

### Font Families
- **Primary**: Inter (system-ui fallback) - All UI text
- **Monospace**: JetBrains Mono - Numerical data, prices, P/L values, tickers

### Type Scale
```
Hero Numbers (portfolio):  text-4xl/5xl font-bold tabular-nums
Section Headers:           text-2xl font-semibold
Card Titles:              text-lg font-medium
Tickers:                  text-xl font-bold monospace
Prices:                   text-lg font-semibold monospace tabular-nums
Body:                     text-base font-normal
Percentages:              text-base font-medium (include +/- prefix)
Labels:                   text-sm font-medium uppercase tracking-wide
Metadata:                 text-xs font-normal
```

**Rule**: Always use `tabular-nums` for numerical alignment.

---

## Layout & Spacing

### Spacing Scale
Use Tailwind units: `2, 4, 6, 8, 12, 16, 24`
- Micro (related items): `gap-2`
- Component padding: `p-4, p-6`
- Card padding: `p-6, p-8`
- Section spacing: `gap-8, space-y-8`
- Page margins: `px-4 md:px-6 lg:px-8`
- Major breaks: `my-12, my-16`

### Container Max-widths
```
Dashboard:      max-w-7xl mx-auto
Forms/Settings: max-w-3xl mx-auto
Symbol Detail:  max-w-6xl mx-auto
Admin:          max-w-full
```

### Breakpoints
```
Mobile:    < 768px (default)
Tablet:    md: 768-1024px
Desktop:   lg: 1024-1440px
Large:     xl: > 1440px
```

---

## Components

### Navigation

**Top Bar** (h-16, fixed)
- Logo left | Mode badge center-right | Account menu right
- Mobile: Hamburger → overlay drawer

**Mode Badge**
```html
<!-- PAPER -->
<span class="px-3 py-1 text-xs font-bold uppercase border rounded-full">Paper</span>

<!-- LIVE -->
<span class="px-3 py-1 text-xs font-bold uppercase bg-primary text-primary-contrast rounded-full">Live</span>
```

**Sidebar** (w-64, collapsible to w-16)
- Grouped sections, active state = filled bg + bold text
- Icons: Heroicons size-5

### Dashboard

**Portfolio Summary Card**
```
Layout: Grid 2-col mobile, 4-col desktop
Padding: p-8, gap-6
Portfolio value: text-4xl font-bold
Day P/L: With directional icon + percentage
Secondary row: Buying power, cash
```

**Positions Table**
- Columns: Symbol | Qty | Avg Price | Last | Change% | P/L | Actions
- Sticky header, `py-4` rows
- Numerical columns: Right-aligned, monospace
- Mobile: Stack columns, essential data only

**Orders Widget**
- Horizontal tabs: Open | Filled | Canceled
- Status badges, timestamps (text-xs)
- Quick actions: Modify/Cancel buttons

### Symbol Detail

**Quote Header**
```
Ticker:        text-3xl font-bold monospace
Company:       text-lg font-normal
Price:         text-4xl font-bold monospace tabular-nums
Change:        text-xl with directional icon
Layout:        Flex row gap-8, wraps mobile
```

**Chart**: h-96 desktop, h-64 mobile
- Range buttons: (1D, 5D, 1M, 6M, 1Y, MAX), rounded-full, text-sm
- Crosshair on hover, volume bars below

**Order Ticket** (w-80/96 desktop sidebar, mobile modal)
```
Order type: Segmented control (Market/Limit/Stop)
Quantity: Large input with +/- buttons
Price: Monospace, tabular-nums
Summary: Key-value pairs
CTA: Full-width h-12 font-semibold
Warnings: Banner with icon above CTA
```

### Forms & Inputs

**Text Inputs**
```
Height: h-12 (h-16 for numerical)
Border: 2px rounded-md
Label: text-sm font-medium mb-2
Helper: text-xs mt-1
Error: Red border + message below
Focus: Ring outline
```

**Buttons**
```
Primary:     h-12 px-6 font-semibold rounded-md
Secondary:   h-12 px-6 font-medium rounded-md bordered
Destructive: Distinct treatment (cancel orders)
Icon:        h-10 w-10 rounded-md
Text:        h-10 px-4 font-medium no-bg
```

### Modals

**Order Confirmation** (max-w-md, centered, p-8, gap-6)
```
- Warning icon top
- Order summary (key-value)
- Risk disclaimer (text-sm)
- Footer: Cancel (secondary) | Confirm (destructive)
```

**Risk Disclaimer** (max-w-2xl)
```
- Scrollable content
- Checkbox: "I accept"
- CTA disabled until checked
- Sticky footer with border-top
```

**Toasts** (w-80/96)
- Position: Bottom-right desktop, top mobile
- Auto-dismiss: 5s (errors persist)
- Icon + message + close button

### Data Visualization

**Watchlist Cards**
```
Size: p-4 h-24
Layout: Symbol/company top, price/change% bottom
Grid: gap-4, responsive columns
Add card: Dashed border + plus icon
```

**Alerts**
- List with dividers
- Rule as readable sentence
- Toggle right, edit/delete icons
- Channel badge

---

## States & Feedback

### Loading
- **Tables/Cards**: Skeleton screens with shimmer
- **Actions**: Button spinner
- **Quote refresh**: Subtle pulse

### Empty States
```
Icon: size-16 centered
Message: text-lg font-medium
Support text: text-sm text-muted
CTA: If applicable
```

### Errors
- Inline below inputs
- Alert banners at section top
- Toast for system errors
- Retry buttons where applicable

### Success
- Toast: "Order placed successfully"
- Subtle highlight animation on updated values
- Checkmark icons

---

## Accessibility

**Keyboard**
- All interactive elements focusable
- Tab order follows visual hierarchy
- Focus: Ring with offset
- Modals trap focus

**Screen Readers**
- ARIA labels on icons/icon buttons
- Status announcements for live updates
- Proper table headers
- Clear form relationships

**Compliance**
- Disclaimers: Always visible, text-xs/sm
- Risk warnings: Icon + bold text + description
- "Not investment advice" footer on trading pages
- PDT warnings: Modal before triggering
- Broker mode switch: Two-step confirmation

---

## Animation (Minimal - Functional Only)

```
Page transitions:   Fade 150ms
Modals:            Scale + fade 200ms
Dropdowns:         Slide 150ms
Toasts:            Slide in 200ms
Live updates:      Pulse on change
Chart crosshair:   Smooth, no delay
```

**NO animations**: Order placement, data tables, button hovers, input focus

---

## Responsive Adaptations

**Mobile**
- Navbar → Hamburger
- Sidebar → Overlay drawer
- Dashboard → Single column stack
- Tables → Horizontal scroll or card layout
- Charts → Reduced height, simplified controls
- Order ticket → Full-screen modal

---

## Images

**Login/Marketing Only**
- Hero: Full-width, h-screen desktop/h-96 mobile
- Dark gradient overlay for text
- CTAs: `backdrop-blur-md`, no hover states

**Application Interface**
- NO decorative images
- Icons: Heroicons only
- Charts: Pure SVG
- Avatars: User initials if no photo

---

## Color & Visual Hierarchy

**Priority Order**
1. Portfolio value + P/L (largest, boldest)
2. Symbol tickers (monospace, bold)
3. Prices (monospace, tabular-nums)
4. Percentages (include +/- prefix)
5. Supporting data (smaller, regular weight)

**Status Colors**
- Positive P/L: Green
- Negative P/L: Red
- Neutral/Pending: Gray
- LIVE badge: High contrast
- PAPER badge: Subtle border