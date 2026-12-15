# GoSphere 🌍

GoSphere is a responsive front-end travel aggregator web application developed for **Front End Engineering-II (25CSE0203) — Project Evaluation-III**. It lets users explore, filter, sort, shortlist, and book sample **Train**, **Flight**, and **Bus** journeys from a local JSON Server mock REST API (with a static JSON fallback for production hosting).

---

## Technologies Used

- **React 19** — Functional components and hooks (`useState`, `useEffect`, `useContext`, `useRef`, `useMemo`, `useCallback`, `lazy`, `Suspense`)
- **Vite 8** — Frontend build tool, dev server, and code-split production bundler
- **React Router DOM (v7)** — Nested layout routing (`MainLayout` + `<Outlet />`), dynamic `:id` routes, and `NavLink` navigation
- **React Context API** — `SearchContext` (shared search filters) and `AppContext` (recent searches, inspected tickets, and active booking state)
- **Redux Toolkit & React-Redux** — Centralized shortlist state (`savedTrips`) across Train, Flight, and Bus pages
- **JSON Server & Fetch API** — Local mock REST API (`http://localhost:3001`) with `AbortController` request cancellation and loading/empty/error/retry states
- **Vitest & React Testing Library** — Automated unit, component, and routing tests (`5` test files, `34` tests)
- **Vanilla CSS** — Scoped per-page styling, Flexbox/Grid layouts, and mobile-responsive design
- **Lucide React** — Travel and UI icons

---

## Key Features

- **Home Page (`/`)**: Hero overview, `ActiveBookingBanner` (shows active confirmed booking or an empty state until a ticket is booked/seen), and travel mode cards for Train, Flight, and Bus.
- **Train Search (`/train`, `/train/:id`)**: Station source/destination search with swap button, manual `DD-MM-YYYY` / `YYYY-MM-DD` date validation, city filtering, `TravelScore` breakdown, sorting (Best / Fastest / Cheapest), Redux shortlist save/unsave, `:id` highlight card, and booking modal.
- **Flight Search (`/flight`, `/flight/:id`)**: City search, passenger counter, Economy/Business class filtering, dynamic badges, sorting, accessible `FlightDetails` modal (also auto-opened via `/flight/:id`), Redux save/unsave, and booking modal.
- **Bus Search (`/bus`, `/bus/:id`)**: Semantic search form, bus type filtering (`All`, `AC Sleeper`, `AC Seater`, `Non-AC Sleeper`), `ComfortMeter`, sorting, accessible `BusDetails` modal (also auto-opened via `/bus/:id`), Redux save/unsave, and booking modal.
- **Shortlist & Booking Workflow**: `Navbar` displays the Redux saved-trips counter and opens `SavedTripsModal`; users can remove trips or book directly (`onBookTrip`) through `BookingForm` with client-side validation and travel date preservation.

---

## Project Folder Structure

```text
GoSphere/
├── GoSphere/                   # Nested Vite + React application root
│   ├── db.json                 # JSON Server database (trains, flights, buses)
│   ├── vercel.json             # SPA rewrites preserving /data/*.json & assets
│   ├── .env.example            # Example VITE_API_BASE_URL configuration
│   ├── public/data/            # Static JSON fallback files for production
│   │   ├── trains.json
│   │   ├── flights.json
│   │   └── buses.json
│   └── src/
│       ├── App.jsx             # Providers, lazy routes, nested MainLayout, :id routes
│       ├── App.test.jsx
│       ├── components/         # Shared UI & accessible modals (Navbar, Footer, BookingForm, etc.)
│       ├── context/            # AppContext.jsx, SearchContext.jsx
│       ├── hooks/              # useModalAccessibility.js (Escape key & focus management)
│       ├── pages/              # Home, Train, Flight, Bus, NotFound
│       ├── redux/              # store.js, travelSlice.js, travelSlice.test.js
│       ├── services/           # api.js, api.test.js
│       ├── styles/             # Home.css, Train.css, Flight.css, Bus.css (scoped styles)
│       └── utils/              # dateUtils.js, searchUtils.js + dateUtils.test.js
└── README.md
```

---

## Getting Started

### 1. Installation

Navigate into the nested application directory and install dependencies:

```bash
cd GoSphere
npm install
```

### 2. Running Locally

Start the JSON Server mock REST API (port `3001`) in one terminal:

```bash
npm run server
```

Start the Vite development server in a second terminal:

```bash
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173/`).

### 3. API Configuration & Production Fallback

- **Local Development**: `src/services/api.js` reads `import.meta.env.VITE_API_BASE_URL` (documented in `GoSphere/.env.example`). When unset during `npm run dev`, it defaults to `http://localhost:3001` and requests `/trains`, `/flights`, and `/buses` from JSON Server (`GoSphere/db.json`).
- **Production Static Fallback**: In production builds without `VITE_API_BASE_URL` configured, `src/services/api.js` falls back to `/data/trains.json`, `/data/flights.json`, and `/data/buses.json` served from `GoSphere/public/data/`. Setting `VITE_API_BASE_URL` switches to a hosted REST API automatically.

### 4. Testing, Linting & Production Build

Run the full Vitest + React Testing Library test suite (`5` test files, `34` tests):

```bash
npm run test
```

Run ESLint:

```bash
npm run lint
```

Build the code-split production bundle:

```bash
npm run build
```

### 5. Vercel Deployment Configuration

- Set Vercel's **Root Directory** to `GoSphere`.
- **Build Command**: `npm run build` · **Output Directory**: `dist`.
- `GoSphere/vercel.json` rewrites client-side routes (`/`, `/train`, `/train/:id`, `/flight`, `/flight/:id`, `/bus`, `/bus/:id`) to `/index.html` while keeping `/data/*.json` and static assets directly accessible.

---

## Architecture Highlights (Evaluation-III)

- **Routing & Code Splitting (`GoSphere/src/App.jsx`)**: Uses `React.lazy()` and `<Suspense>` to split `Home`, `Train`, `Flight`, `Bus`, and `NotFound` into separate chunks, nested inside `MainLayout` (`Navbar` + `<main><Outlet /></main>` + `Footer`), alongside dynamic `:id` routes (`/train/:id`, `/flight/:id`, `/bus/:id`).
- **Context API (`SearchContext` & `AppContext`)**: `SearchContext` shares the latest search criteria for Train, Flight, and Bus; `AppContext` manages recent searches, recently inspected tickets, and active/confirmed booking details (`saveBooking`, `cancelBooking`, `recordSearch`, `recordSeenTicket`, `selectRecentTicket`).
- **Redux Toolkit (`GoSphere/src/redux/`)**: `travelSlice` stores `savedTrips` (`saveTrip`, `removeTrip`, `clearSavedTrips`), powering shortlist buttons across pages, the `Navbar` saved counter, and `SavedTripsModal` (including booking directly from saved trips via `onBookTrip`).
- **Custom Hooks & Performance**: `useModalAccessibility` centralizes modal Escape-key closing and focus management; `useMemo` optimizes search filtering and sorting; `useRef` manages hero scroll targets and modal focus; `useCallback` stabilizes modal callbacks.

---

## Note on Scope

This is an academic front-end demonstration project. All travel records in `GoSphere/db.json` and `GoSphere/public/data/*.json`, as well as bookings and search results, are client-side mock/sample data; no live airline, railway, bus, or payment APIs are connected.
