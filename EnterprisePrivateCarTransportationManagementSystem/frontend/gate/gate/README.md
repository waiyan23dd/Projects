# PrivateRide Gate Frontend

A standalone React/Vite application for Gate Staff. Keep this project separate from `frontend/customer`.

## Run locally

```bash
npm install
npm run dev
```

Vite runs on `http://localhost:5174`.

Create `.env` when the backend is not running at the default address:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

## Project structure

```text
src/
  api/                 Axios client and JWT interceptor
  app/store.js         Redux Toolkit store
  reducers/            Auth and domain-specific Redux reducers/thunks
  selectors/           Selectors for each domain and dashboard/report views
  components/
    common/            Reusable UI component exports
    layout/            Layout component exports
    modals/            Modal component exports
  layouts/             Main Gate application layout
  pages/               Login, dashboard, bookings, customers, drivers,
                       vehicles, queue, fares, payments, trips,
                       notifications and reports
  localization/
    en.json             English translations
    my.json             Myanmar translations
  i18n.js               i18next configuration
  App.jsx               Application routes and protected routing
  main.jsx              React/Redux/router entry point
```

## Redux

The Redux store is in `src/app/store.js`. Operational state is grouped under `state.gate`, with separate reducers for bookings, customers, drivers, vehicles, vehicle queues, trips, payments, fares and notifications. Auth is stored separately under `state.auth`.

Each domain reducer exports its async load thunk. Domain selectors are in `src/selectors/`.

## Localization

English and Myanmar are supported. The language selector saves the selected language in `localStorage` as `gateLanguage`.

## Backend connection

The Axios base URL defaults to `http://localhost:8080/api`. JWT is read from `gateAccessToken` and sent as a Bearer token. The login page uses `POST /api/auth/login` and permits only users whose returned role is `GATE`.

The pages retain the API paths and request patterns from the supplied Gate project. Please compare endpoint mappings with the currently running backend before deployment, especially write operations and role permissions.

## CORS

The backend must allow the Gate origin `http://localhost:5174` (and optionally `http://127.0.0.1:5174`). A sample SecurityConfig patch is provided in `backend-patch/`. Merge only the CORS origin additions into your existing security configuration; do not replace your role-based authorization rules with the sample.

## Source formatting and Redux reducers

- Redux reducer modules are stored as `.jsx` files in `src/reducers/`.
- Redux store configuration is in `src/app/store.js`.
- Selectors are separated under `src/selectors/`.
- API list responses are normalized in `src/utils/normalizeList.js`, so Redux collection state remains an array even when the backend returns a Spring Page or a wrapped response.
- JSX components and pages use consistent indentation and aligned JSX tags.
