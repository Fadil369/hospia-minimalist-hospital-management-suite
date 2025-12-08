# Hospia — Minimalist Hospital Management Suite

[![[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Fadil369/hospia-minimalist-hospital-management-suite)]](https://deploy.workers.cloudflare.com/?url=${repositoryUrl})

Hospia is a production-oriented hospital management single-page web application built on Cloudflare Workers with Durable Object storage. It features a beautiful, highly-polished frontend including a dashboard, patient management, appointment scheduling, staff roster, and analytics. The system emphasizes visual excellence with minimalist design, smooth interactions, and responsive layouts, while providing core workflows like patient CRUD operations, appointment conflict detection, and mock-seeded entities for demo purposes.

## Key Features

- **Dashboard**: Hero summary with gradient textures, KPI cards (patients, appointments, beds, billing), upcoming appointments list, and occupancy sparklines for quick insights.
- **Patients**: Searchable registry with detailed cards, demographics, notes, visit history, and quick-add/edit modals with empty-state handling.
- **Appointments**: Calendar-like grouped list, quick-create sheets with staff availability hints, conflict detection, and filters by department/location.
- **Staff**: Rota overview, directory with roles and contacts, quick actions for messaging and scheduling.
- **Inventory (Mock)**: Consumables list with low-stock alerts and reorder prompts.
- **Billing (Mock)**: Invoice snapshots and totals with placeholder actions.
- **Lightweight Auth**: Prefilled demo clinician account (no external OAuth).
- **Serverless Backend**: Atomic operations via Durable Objects for entities (Patient, Appointment, Staff, Inventory).
- **Mobile-First UX**: Responsive design with smooth animations, micro-interactions, and touch-friendly controls.
- **Data Persistence**: Paginated lists, optimistic updates, and timezone-safe scheduling using IndexedEntity patterns.

The app is designed for rapid deployment and demo, with seeded mock data for immediate functionality.

## Technology Stack

- **Frontend**: React 18, React Router 6, shadcn/ui components, Tailwind CSS 3, Framer Motion for animations, TanStack Query for data fetching/caching, Recharts for visualizations, date-fns for date handling, Sonner for toasts, Lucide React for icons, Zustand for state management.
- **Backend**: Hono for API routing, Cloudflare Workers for serverless execution, Durable Objects (via custom IndexedEntity library) for persistent storage.
- **Build Tools**: Vite for bundling, TypeScript for type safety, Tailwind CSS Animate for transitions.
- **Deployment**: Cloudflare Workers with Wrangler CLI.

Shared types ensure type-safe communication between frontend and backend.

## Quick Start

### Prerequisites

- Bun 1.0+ (package manager and runtime)
- Node.js 18+ (for development tools)
- Cloudflare account (for deployment)

### Installation

1. Clone the repository:
   ```
   git clone <repository-url>
   cd hospia
   ```

2. Install dependencies using Bun:
   ```
   bun install
   ```

3. Generate Cloudflare Worker types (if deploying):
   ```
   bun run cf-typegen
   ```

The project uses a single Durable Object binding (`GlobalDurableObject`) for all entity storage. No additional configuration is needed.

## Usage

### Local Development

Start the development server:
```
bun run dev
```

The app will be available at `http://localhost:3000`. The frontend proxies API calls to the Worker backend automatically in dev mode.

Key workflows:
- **Dashboard**: View KPIs and upcoming appointments (auto-refreshes via TanStack Query).
- **Patients**: Search, add/edit patients via modals; details show in side sheets.
- **Appointments**: Create bookings with availability checks; conflicts show toast notifications.
- **Staff/Inventory/Billing**: Browse rosters, mock inventory, and billing snapshots.

Mock data is seeded on first API call. Use the search bar for quick navigation.

### API Endpoints

The backend exposes RESTful endpoints under `/api/*`. Examples (using `curl` or fetch):

- List patients: `GET /api/patients?limit=10&cursor=abc123`
- Create patient: `POST /api/patients` with JSON body `{ "name": "John Doe", "dob": "1980-01-01" }`
- List appointments: `GET /api/appointments?date=2023-10-01`
- Create appointment: `POST /api/appointments` with `{ "patientId": "p1", "staffId": "s1", "start": 1696118400000 }`

Responses follow `ApiResponse<T>` format: `{ success: boolean; data?: T; error?: string }`. Use the `api` helper in `src/lib/api-client.ts` for frontend calls.

## Development Instructions

### Project Structure

- **Frontend (`src/`)**: React components, pages, hooks, and utilities. Pages are routed via React Router.
- **Backend (`worker/`)**: Hono routes in `user-routes.ts`; entities extend `IndexedEntity` from `core-utils.ts`.
- **Shared (`shared/`)**: Types and mock data for type-safe API contracts.
- **UI Components**: Leverage shadcn/ui in `src/components/ui/` for consistent, accessible primitives.

### Adding Entities

1. Define types in `shared/types.ts` (e.g., `interface Patient { id: string; name: string; ... }`).
2. Create entity class in `worker/entities.ts` extending `IndexedEntity<Patient>` with `static seedData`.
3. Add routes in `worker/user-routes.ts` using helpers like `PatientEntity.create(env, data)`.
4. Use `api` in frontend to interact (e.g., `const patients = useQuery({ queryKey: ['patients'], queryFn: () => api('/api/patients') })`).

### Styling and Theming

- Tailwind utilities with custom theme in `tailwind.config.js` (minimalist palette: teal primary, amber accent, neutral grays).
- Dark mode support via `next-themes` (toggle with `ThemeToggle` component).
- Responsive: Mobile-first with Tailwind breakpoints; root wrapper enforces max-width and gutters.

### Best Practices

- Use primitives-only selectors for Zustand to prevent re-render loops.
- Handle loading/error states with TanStack Query and shadcn Skeleton/Alert.
- Ensure timezone safety: Store UTC epochs, localize with date-fns.
- Test APIs: Seed runs automatically; use `await Entity.ensureSeed(env)` in routes.

Lint and type-check:
```
bun run lint
bunx tsc --noEmit
```

## Deployment

Deploy to Cloudflare Workers for global edge execution with Durable Object persistence:

1. Install Wrangler CLI: `bun add -g wrangler`
2. Login: `wrangler login`
3. Deploy:
   ```
   bun run deploy
   ```
   This builds the frontend (Vite) and deploys the Worker bundle.

The app uses a single-page application asset pattern: Static files serve the React app; API routes (`/api/*`) hit the Worker.

For production:
- Set custom domain in Cloudflare dashboard.
- Monitor via Cloudflare Observability (enabled in `wrangler.jsonc`).
- Scale: Durable Objects handle contention automatically via CAS patterns.

[![[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/Fadil369/hospia-minimalist-hospital-management-suite)]](https://deploy.workers.cloudflare.com/?url=${repositoryUrl})

## License

This project is MIT licensed. See [LICENSE](LICENSE) for details (add if not present). Mock data is for demo only; do not use for real PHI/PII.