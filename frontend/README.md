# Bloom Frontend

React 18 + Vite 5 web application for the **Bloom Shared Habit Tracker**, built from the team's Figma design system.

## Run Locally

1. Install dependencies and start the dev server:
   ```bash
   pnpm install
   pnpm dev
   ```
2. Open the local URL printed by Vite.
3. For full live persistence (auth, profile, goals, categories, habits, check-ins, streaks, badges, friends, and shared goals), start `bloom.api` on `http://localhost:5212`. Vite proxies `/api/*` requests to the .NET API automatically.
4. To browse every screen without running the API or database, choose **Explore a preview of the app** on the login screen (uses sample data and browser `localStorage`).

## Build for Production

```bash
pnpm build
```

In production (`.github/workflows/azure-deploy.yml`), `frontend/dist/` is copied into `bloom.api/wwwroot/` and served directly by ASP.NET Core alongside the API.
