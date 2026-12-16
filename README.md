# SkillBarter — Zero-Money Skill & Time-Banking Platform (Midterm Project)

A fast, submission-ready full-stack **MVC** web application built with **HTML, CSS, JavaScript**, **Node.js + Express**, and **SQLite** (using Node's built-in `node:sqlite` module — zero native compilation, zero build step, instant load).

## Architecture (MVC)
- **Model (`backend/models/`)**: Encapsulates all SQLite queries and ACID Escrow transactions (`userModel.js`, `skillModel.js`, `bookingModel.js`, `ledgerModel.js`, `reviewModel.js`).
- **View (`backend/views/` & `public/`)**: `responseView.js` standardizes JSON API responses on the server, and `public/` (`index.html`, `css/style.css`, `js/app.js`) renders the fast, interactive UI.
- **Controller (`backend/controllers/`)**: Validates inputs, enforces business rules, and connects Models to Views.

## Quick Start (2 Commands!)
From the root `skillbarter/` folder:
```powershell
copy backend\.env.example backend\.env
npm run install:backend
npm start
```
Open **http://localhost:5000** in your browser.
*(SQLite database `database/skillbarter.db` is created and seeded automatically on first launch.)*

## Key Features
- **Instant Signup Bonus:** New users immediately receive **3.00 free Time Credits**.
- **Interactive Marketplace:** Debounced live search, category filter pills, and smooth card animations.
- **ACID Escrow Bookings:** Booking locks credits inside a SQLite transaction (`time_credits` → `locked_credits`). Completing a session releases credits to the mentor (`EARNED`); cancelling or rejecting automatically refunds the learner (`ESCROW_REFUND`).
- **Credit Ledger & Reviews:** Transparent transaction history and interactive 5-star rating picker that updates mentor ratings automatically.
