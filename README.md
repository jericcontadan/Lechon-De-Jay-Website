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

The admin PIN is a front-end demo only and does not provide real security. Real order management requires a server-side login and storage.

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
├── reserve.html
├── event.html
├── style.css
├── script.js
├── assets/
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




