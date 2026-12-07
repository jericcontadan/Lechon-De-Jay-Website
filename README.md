# Project Overview



Lechon De Jay is a static website and demo ordering prototype for a Filipino lechon store in Casimiro Westville, Ligas 2, Bacoor City, Cavite. The store is open daily from 10 AM to 10 PM and offers dine-in and takeout only.

## Purpose

This project presents the store's menu, services, reservation and event-booking information, and prototype ordering and account-management interfaces. Requests are stored only in the visitor's browser; there is no server, database, or payment processing.

## Team Members & Roles

| Member | Role |
| --- | --- |
| Salcedo, Tristan Anjelo A. | Project Manager |
| Contadan, Jeric G. | Repository & Deployment Manager |
| Olvina, Drew Carlos R. | Front-End Developer |
| Pascual, Meg-Ryan O. | UI/UX Designer |
| Panis, Jayson T. | Content Writer |

Submitted to: Doc. Mary Joy Viñas

## Tools Used

- HTML
- CSS
- JavaScript
- Visual Studio Code
- Git and GitHub
- GitHub Pages

## Features

- Responsive home, about, menu, gallery and contact pages
- Menu category filtering and item-name search
- Form validation with accessible inline errors
- One Order page with Order Now, Reserve Lechon and Book an Event tabs
- Menu-item cards with photos, keyboard-accessible quantity controls and live peso totals
- Lechon size calculator on the home page and reservation and event forms
- Clickable event descriptions with suggested sizes and editable price placeholders
- Orders saved in browser localStorage with a reference number and confirmation
- Customer order tracker with item details, status progress and pending-order cancellation
- Hidden demo admin dashboard with PIN entry, local analytics, sales chart, top items, order types and status controls
- Clearly marked demo orders and a confirm-before-clear action
- Store open/closed status in Asia/Manila time
- Scroll reveal, card hover, button press, tab and confirmation animations; reduced-motion support
- Responsive navigation, keyboard support and visible focus outlines
- Shared footer with store hours, address, payment options and Facebook link

### Admin menu control

- **Menu availability** section in the admin dashboard lists every menu item and lechon size with a **Mark sold out / Mark available** toggle and an editable price (whole pesos)
- Settings are saved in localStorage under `lechonDeJayMenu`; only items that differ from the defaults are stored
- Menu and Order pages show a **Sold out** badge, disable the item's Order/Reserve link and **+** button, and use edited prices in totals, size dropdowns, add-ons and the size calculator
- If an item sells out while a customer has it selected (admin open in another tab), it is removed with a message, and the menu is checked again on submit
- **Reset menu** restores all default prices and availability
- Menu-page **Reserve** buttons open the Reserve Lechon tab with that size preselected

### Ask Jay chat assistant

- Floating **Ask Jay** button with the mascot (`assets/mascot.png`) on every page opens a small chat panel
- Rule-based keyword answers for hours and "open now", location and map, payment (cash, GCash, Maya; no cards), delivery (none), menu prices, lechon sizes (e.g. "how big for 40 guests"), how to order/reserve/book, order tracking and contact
- Uses the admin's current prices and skips sold-out lechon sizes; quick-reply chips; friendly fallback with a link to Contact
- Keyboard accessible: Esc closes, focus returns to the button, replies are announced with `aria-live`

### Receipt, ready time and order lookup

- After a successful submit, a receipt dialog shows the reference number, items, total, payment, pickup date/time and estimated ready time (meals: about 20 minutes after the chosen time slot; lechon and events: on the chosen date)
- **Print / Save as PDF** uses `window.print()` with a print stylesheet that prints only the receipt
- Orders page: **Track by reference number** (e.g. `LDJ-0001`, `ldj-1` or `1`) highlights the matching order, or shows a clear "not found" message; `orders.html?ref=LDJ-0001` opens straight to it

### Installable app (PWA)

- `manifest.webmanifest` with name, colors and 192/512 px icons made from the logo; every page links it and sets `theme-color`
- `service-worker.js` caches all pages, CSS, JS and images so the site works offline; pages, CSS and JS load from the network first (cached copy when offline), images from the cache first
- Relative paths, so it works under `/Lechon-De-Jay-Website/` on GitHub Pages. Service workers need https or localhost, so they do not run when a file is opened directly
- When adding or renaming files, update `PRECACHE_FILES` in `service-worker.js` and raise `CACHE_VERSION`

### Reports

- Admin date range filter: **Today / Last 7 days / Last 30 days / All** updates the metrics, sales chart (hourly for today, daily up to 31 days, monthly for longer), top items and orders by type
- Ranges use the date each request was placed; cancelled orders are not counted in sales. The Recent orders table always shows all dates so pending requests are never hidden
- **Export to CSV** downloads the filtered orders (id, type, date, time, name, items, total, payment, status), with values quoted safely for spreadsheet apps

The admin PIN is a front-end demo only and does not provide real security. Real order management requires a server-side login and storage. All data (orders, menu settings) lives in the visitor's own browser.

## Site Structure

```text
Lechon-De-Jay-Website/
├── index.html
├── about.html
├── menu.html
├── gallery.html
├── contact.html
├── order.html
├── orders.html
├── admin.html
├── register.html
├── login.html
├── profile.html
├── reserve.html            (redirects to order.html?tab=reserve)
├── event.html              (redirects to order.html?tab=event)
├── cart.html               (redirects to order.html?tab=order)
├── style.css
├── script.js
├── manifest.webmanifest    (installable app settings)
├── service-worker.js       (offline caching)
├── assets/                 (photos, logo, mascot.png, icon-192.png, icon-512.png)
├── README.md
├── .gitignore
└── LICENSE
```

## Design Concept

- Roast Red: `#B5361B`
- Deep Brown: `#3B1F14`
- Golden: `#E9A23B`
- Warm White: `#FBF3EE`
- Charcoal: `#2B2B2B`
- Typography: Playfair Display for headings and Open Sans for body text
- Layout: Responsive card-based pages with semantic HTML, accessible forms, consistent spacing and reduced-motion support

## Deployment

- Repository: https://github.com/jericcontadan/Lechon-De-Jay-Website
- Live site: https://jericcontadan.github.io/Lechon-De-Jay-Website

## How to Run Locally

1. Install Visual Studio Code and the Live Server extension.
2. Open the project folder in VS Code.
3. Right-click `index.html` and select **Open with Live Server**.

Live Server runs on localhost, so the offline service worker works there too. To try the admin features, open `admin.html` and enter the demo PIN **2026**; use **Load demo data** for sample orders.

### Browser storage keys

| Key | Contents |
| --- | --- |
| `lechonDeJayOrders` | Saved orders, reservations and event bookings |
| `lechonDeJayMenu` | Admin menu settings (edited prices and sold-out items) |

## Lessons Learned

- Semantic HTML and accessible labels improve the usability of static prototypes.
- Responsive layouts and reusable CSS classes keep the site visually consistent.
- Vanilla JavaScript can provide validation, filtering, browser-local order storage and dynamic status updates without external libraries.
- GitHub Pages can host and deploy the static site directly from a repository.
- Clear content placeholders and asset checks help prevent broken pages.

## Timeline

| Phase | Activities | Schedule |
| --- | --- | --- |
| Proposal | Planning and wireframe | September 2026 |
| Development | Coding and testing | Oct–Nov 2026 |
| Deployment | GitHub setup and launch | Nov 21–23, 2026 |
| Submission | Final documentation | Nov 23, 2026 |




