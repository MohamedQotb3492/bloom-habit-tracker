# Bloom — Shared Habit Tracker

A full-stack collaborative Habit Tracker built with an **ASP.NET Core Web API (.NET 10)** backend and a **React 18 + Vite 5** frontend. Users can organize habits under prioritized goals, log daily check-ins (including yesterday backfills), track streaks and 35-day heatmaps, unlock 8 milestone badges, and collaborate with friends on shared goals.

---

## Features

- **Authentication & Profile:** JWT Bearer authentication (120-minute tokens), BCrypt password hashing, profile display-name editing, and safe transactional account deletion.
- **Goals & Categories:** CRUD goals with `Low` / `Medium` / `High` priority, date or priority sorting, optional habit categories, and 3 visibility modes (`Private`, `View`, `Shared`).
- **Habits:** Belong to a goal and support two tracking modes — `Completed` (yes/no) or `Amount` (numeric with unit and optional daily target) — plus pause/resume (`IsActive`) and moving between goals.
- **Daily Check-Ins & Stats:** Log, edit/upsert, or undo check-ins for today and yesterday, with `DaysCompleted` or `AverageDailyAmount`/`TotalAmount` stats and a 35-day activity heatmap.
- **Streaks & Milestone Badges:** Gap-bridging streak calculation (including yesterday backfills), configurable timezone day rollover (`App:TimeZone`, default `Africa/Cairo`), and 8 seeded milestone badges (`3, 7, 30, 90, 180, 360, 720, 1000` days).
- **Friends & Shared Goals:** Send, accept, decline, or cancel friend requests by username; view friends' `View` and `Shared` goals; edit and check in together on `Shared` goals.
- **Offline Preview Mode:** Explore every screen in the React UI with sample data directly from the login screen without starting the API or database.

---

## Tech Stack

- **Backend (`bloom.api/`):** ASP.NET Core Web API (.NET 10, controllers), Entity Framework Core 10 (Code-First) + SQL Server, JWT Bearer authentication, `BCrypt.Net-Next`, FluentValidation, Swagger UI (`Swashbuckle.AspNetCore` with XML endpoint descriptions), RFC 7807 `ProblemDetails` global exception handling (including `409` unique-conflict mapping and `503` Azure SQL cold-start handling).
- **Frontend (`frontend/`):** React 18, Vite 5 (`pnpm`), responsive custom CSS design system (`styles.css`, `screens.css`), proxying `/api` requests to the .NET API in development and bundled into `bloom.api/wwwroot/` in production.
- **CI/CD (`.github/workflows/`):**
  - `ci.yml`: Runs `dotnet restore`, `dotnet build` (Release), and `dotnet test` on pushes and PRs to `main`.
  - `azure-deploy.yml`: Builds the React frontend with `pnpm`, copies `frontend/dist/` into `bloom.api/wwwroot/`, publishes `bloom.api`, and deploys the unified app to **Azure App Service**.

---

## Prerequisites

- [.NET 10 SDK](https://dotnet.microsoft.com/)
- **SQL Server:** LocalDB (Windows), [Docker](https://www.docker.com/) (Linux / macOS), or Azure SQL
- [Node.js](https://nodejs.org/) + [pnpm](https://pnpm.io/) *(only needed for the frontend)*

---

## Running the Backend (`bloom.api`)

### 1. Restore local tools
```bash
dotnet tool restore
```

### 2. Set your local JWT signing key (one-time, required)
Every developer sets their own secret key (at least 32 characters) in `user-secrets`. It is never committed to Git.
```bash
cd bloom.api
dotnet user-secrets set "Jwt:Key" "any-random-secret-at-least-32-characters-long"
cd ..
```
*(You can generate a strong key with `openssl rand -base64 32`.)*

### 3. Configure SQL Server
- **Windows (LocalDB):** No extra config needed — `bloom.api/appsettings.Development.json` points to `(localdb)\MSSQLLocalDB`.
- **Linux / macOS (Docker):**
  ```bash
  docker run -d --name bloom-sql \
    -e ACCEPT_EULA=Y \
    -e MSSQL_SA_PASSWORD='Bloom_Dev123!' \
    -p 1433:1433 \
    mcr.microsoft.com/mssql/server:2022-latest

  cd bloom.api
  dotnet user-secrets set "ConnectionStrings:Default" "Server=localhost,1433;Database=Bloom;User Id=sa;Password=Bloom_Dev123!;TrustServerCertificate=True"
  cd ..
  ```

### 4. Apply database migrations
Creates all tables, unique indexes, the 8 milestone badges (`3, 7, 30, 90, 180, 360, 720, 1000` days), and the development seed user:
```bash
dotnet dotnet-ef database update --project bloom.api
```

### 5. Run the API
```bash
dotnet run --project bloom.api
```

### 6. Explore & Test with Swagger UI
Open **`http://localhost:5212/swagger`** (all 38 endpoints include inline descriptions):
1. Register a user via `POST /api/auth/register` (or sign in via `POST /api/auth/login`).
2. Copy the `token` from the response.
3. Click **Authorize** at the top right and paste the token *(no `Bearer ` prefix needed)*.

---

## Running the Frontend (`frontend`)

```bash
cd frontend
pnpm install
pnpm dev
```

- Open the local URL printed by Vite.
- Vite proxies `/api/*` to `http://localhost:5212` (start `bloom.api` first for live persistence across all screens).
- On the login screen, you can also select **Explore a preview of the app** to browse every screen with sample data without running the API.
- Production build: `pnpm build`.

---

## Deployment (Azure App Service)

`.github/workflows/azure-deploy.yml` deploys both the frontend and backend as a single Azure Web App on pushes to `main` once configured:
1. Set the GitHub repository variable **`AZURE_WEBAPP_NAME`**.
2. Set the GitHub repository secret **`AZURE_WEBAPP_PUBLISH_PROFILE`**.
3. Configure Azure App Service environment variables:
   - Connection string **`Default`** (Azure SQL)
   - App setting **`Jwt__Key`** (32+ character secret)
   - Optional: **`App__TimeZone`** (defaults to `Africa/Cairo`), **`Swagger__Enabled`** (defaults to `true`)

---

## Available API Endpoints (38)

All endpoints require a valid JWT Bearer token by default (fallback `[Authorize]` policy) unless marked **Public**.

| Method | Route | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/register` | Public | Register a new user account and receive a JWT |
| `POST` | `/api/auth/login` | Public | Sign in by username or email and receive a JWT |
| `GET` | `/api/users/me` | Required | Get the current user's profile |
| `PUT` | `/api/users/me` | Required | Update the current user's display name |
| `DELETE` | `/api/users/me` | Required | Permanently delete the current user's account and data |
| `GET` | `/api/goals?sortBy=date\|priority` | Required | List current user's goals |
| `GET` | `/api/goals/{id}` | Required | Get a goal by ID (owner or friend on visible goal) |
| `POST` | `/api/goals` | Required | Create a goal |
| `PUT` | `/api/goals/{id}` | Required | Update a goal (owner or friend on shared goal; owner-only visibility) |
| `DELETE` | `/api/goals/{id}` | Required | Delete a goal (owner only) |
| `GET` | `/api/categories` | Required | List habit categories ordered alphabetically |
| `POST` | `/api/categories` | Required | Create a habit category |
| `GET` | `/api/habits/{id}` | Required | Get a habit by ID |
| `GET` | `/api/goals/{goalId}/habits?sortBy=date\|priority` | Required | List habits in a goal |
| `POST` | `/api/habits` | Required | Create a habit under a goal |
| `PUT` | `/api/habits/{id}` | Required | Update a habit |
| `PATCH` | `/api/habits/{id}/goal` | Required | Move a habit to another goal |
| `DELETE` | `/api/goals/{goalId}/habits/{habitId}` | Required | Remove and delete a habit from a goal |
| `DELETE` | `/api/habits/{id}` | Required | Delete a habit |
| `GET` | `/api/habits/{habitId}/check-ins?days=35` | Required | List recent check-ins for a habit |
| `POST` | `/api/habits/{habitId}/check-ins` | Required | Log a check-in for today (defaults to `TargetCount` for Amount habits when omitted) |
| `POST` | `/api/habits/{habitId}/check-ins/yesterday` | Required | Backfill a check-in for yesterday |
| `PUT` | `/api/habits/{habitId}/check-ins` | Required | Create or update today's check-in amount/note |
| `PUT` | `/api/habits/{habitId}/check-ins/yesterday` | Required | Create or update yesterday's check-in amount/note |
| `DELETE` | `/api/habits/{habitId}/check-ins` | Required | Undo today's check-in and recalculate streaks |
| `DELETE` | `/api/habits/{habitId}/check-ins/yesterday` | Required | Undo yesterday's check-in and recalculate streaks |
| `GET` | `/api/habits/{habitId}/check-ins/stats` | Required | Get check-in stats and streak info for a habit |
| `GET` | `/api/habits/{habitId}/streak` | Required | Get a habit's streak, next milestone, and earned badges |
| `GET` | `/api/streaks/summary` | Required | Get overall streak summary across the current user's habits |
| `GET` | `/api/badges` | Required | List all 8 milestone badges with earned status |
| `GET` | `/api/badges/me?habitId=` | Required | List badges earned by the current user (optionally filtered by habit) |
| `POST` | `/api/friends/requests` | Required | Send a friend request by username |
| `POST` | `/api/friends/requests/{id}/accept` | Required | Accept a pending friend request |
| `POST` | `/api/friends/requests/{id}/decline` | Required | Decline a pending friend request |
| `GET` | `/api/friends` | Required | List accepted friends |
| `GET` | `/api/friends/requests/pending` | Required | List incoming and outgoing pending friend requests |
| `DELETE` | `/api/friends/{id}` | Required | Unfriend or cancel an outgoing pending request |
| `GET` | `/api/friends/{friendId}/goals?sortBy=date\|priority` | Required | List a friend's visible (`View` & `Shared`) goals |

---

## Project Structure

```text
bloom/
├── bloom.api/
│   ├── Common/           # AppClock, ICurrentUser, CurrentUser, IPermissionService, GlobalExceptionHandler
│   ├── Controllers/      # GoalsController, CategoriesController, HabitsController
│   ├── Data/             # AppDbContext, DevSeeder, Entities/
│   ├── DTOs/             # Goal, Category & Habit DTOs
│   ├── Features/
│   │   ├── Auth/         # AuthController, AuthService, JwtTokenService, Dtos/, Validators/
│   │   ├── Friends/      # FriendsController, FriendService, PermissionService, Dtos/, Validators/
│   │   ├── Streaks/      # StreaksController, StreakService, StreakCalculator, Dtos/
│   │   └── Users/        # UsersController, UserService, Dtos/, Validators/
│   ├── Services/Habits/  # HabitService, IHabitService, HabitServiceResult
│   ├── CheckInsController.cs / CheckInService.cs / CheckInDtos.cs
│   ├── Migrations/       # EF Core migrations
│   └── Program.cs
├── frontend/
│   └── src/              # App.jsx, api.js, main.jsx, styles.css, screens.css
├── .github/workflows/    # ci.yml (build & test) and azure-deploy.yml (Azure App Service CD)
├── bloom.sln
└── dotnet-tools.json     # Pinned dotnet-ef version (10.0.14)
```

---

## Team Conventions

- **Secrets:** Never commit `Jwt:Key` or database passwords. Always use `dotnet user-secrets` locally and environment variables in production.
- **Database schema & migrations:** Only Dev 1 modifies `bloom.api/Data/Entities/` or runs `dotnet ef migrations add`. Request schema changes via Dev 1 to avoid migration conflicts.
- **Current user:** Always resolve the logged-in user via `ICurrentUser.UserId` — never accept a `userId` in a request body.
- **DTOs:** Always return DTOs from endpoints, never EF Core entity classes.
- **Routes:** Prefix all API routes with `/api/...`.
- **Cascade deletes:** When deleting a `Habit` or `Goal`, delete linked `UserBadges` first in the same transaction (`UserBadge.Habit` uses `DeleteBehavior.Restrict`).
