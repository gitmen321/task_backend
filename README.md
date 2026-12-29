# Request a Quote API

A stateless Express and TypeScript API for creating quote requests, submitting quotes, and browsing requests with category filtering and cursor pagination.

## Architecture

```mermaid
flowchart TD
  client["Next.js client or Postman"] --> middleware["Express middleware<br/>Helmet, CORS, JSON limit, rate limits"]
  middleware --> routes["API routers<br/>Auth, Requests, Quotes"]
  routes --> auth["Register and login<br/>public routes"]
  routes --> guard["JWT authentication<br/>protects request and quote routes"]
  auth --> controllers["Controllers"]
  guard --> controllers
  controllers --> services["Services"]
  services --> repositories["Repositories"]
  repositories --> prisma["Prisma 7<br/>PostgreSQL adapter"]
  prisma --> database[("PostgreSQL<br/>User, QuoteRequest, Quote")]
```

The API is a modular monolith: authentication, requests, and quotes are separate modules in one Express application. Each module follows the controller, service, and repository pattern.

Authentication is stateless: the API returns a JWT after login, and protected routes validate the bearer token on each request. The current rate limiter stores counts in the API process. If the API is later run across multiple instances, use a shared rate-limit store such as Redis.

## Request workflow

```mermaid
sequenceDiagram
  actor User
  participant API as Express API
  participant DB as PostgreSQL

  User->>API: Register or log in
  API->>DB: Read or create user
  API-->>User: Return JWT
  User->>API: Create request with Bearer token
  API->>DB: Save request
  API-->>User: Return created request
  User->>API: List/filter requests with cursor
  API->>DB: Query indexed requests and quote counts
  API-->>User: Return items and next cursor
  User->>API: Submit quote with Bearer token
  API->>DB: Save quote
  API-->>User: Return quote result
```

## API

All request and quote routes require:

```http
Authorization: Bearer <accessToken>
```

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/health` | Check API and database connectivity |
| `POST` | `/api/v1/auth/register` | Register an account |
| `POST` | `/api/v1/auth/login` | Log in and receive a JWT |
| `GET` | `/api/v1/requests` | List requests; supports `category`, `limit`, and `cursor` |
| `POST` | `/api/v1/requests` | Create a request |
| `POST` | `/api/v1/requests/:requestId/quotes` | Submit a quote for a request |

### Create a request

```json
{
  "title": "Renovate a two-bedroom apartment",
  "category": "Home Renovation",
  "budgetAed": 25000,
  "city": "Dubai"
}
```

### List requests

Example:

```http
GET /api/v1/requests?category=Home%20Renovation&limit=20
```

The response includes request items, each with its quote count, plus pagination information containing `limit`, `hasMore`, and `nextCursor`. Pass `nextCursor` as the next request’s `cursor` value to fetch another page.

Pagination uses a cursor based on `createdAt` and `id`, rather than offset pagination. The matching database indexes support chronological listing and category filtering.

### Submit a quote

```http
POST /api/v1/requests/20000000-0000-4000-8000-000000000001/quotes
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "amountAed": 23000,
  "message": "Includes materials and labor."
}
```

A user cannot quote their own request, and a provider can submit at most one quote per request.

## Data model and indexes

- `User` stores registered accounts and password hashes.
- `QuoteRequest` stores the title, category, AED budget, city, status, owner, and timestamps.
- `Quote` stores the provider’s proposed amount and optional message.

Database indexes:

- Requests by `createdAt DESC, id DESC` for cursor pagination.
- Requests by `category, createdAt DESC, id DESC` for filtered pagination.
- Quotes by `providerId`.
- A unique `(requestId, providerId)` constraint prevents duplicate provider quotes and supports request quote lookups.

## Security and validation

- Passwords are hashed with bcrypt.
- JWT authentication protects request and quote routes.
- Zod schemas validate request bodies and return clear validation errors.
- Helmet adds standard HTTP security headers.
- CORS is restricted to the configured frontend origin.
- JSON request bodies are limited to 32 KB.
- General API rate limit: 200 requests per 15 minutes.
- Authentication rate limit: 10 requests per 15 minutes.
- Unknown routes and application errors use centralized error handlers.

## Run locally with PostgreSQL

Requirements: Node.js 26, pnpm 10, and a local PostgreSQL server.

1. Create a local database and user if you have not already done so. Configure the connection in `.env`.
2. Install dependencies and prepare the Prisma client:

   ```powershell
   pnpm install
   pnpm exec prisma generate
   ```

3. Apply the checked-in migrations and add sample data:

   ```powershell
   pnpm exec prisma migrate deploy
   pnpm db:seed
   ```

4. Start the API:

   ```powershell
   pnpm dev
   ```

The API runs at `http://localhost:4000`. Check `http://localhost:4000/health` for the database connection status.

The seed creates these demo accounts. All three use the password `DemoPass123!`.

| Role | Email |
| --- | --- |
| Customer | `demo.customer@example.com` |
| Provider | `demo.provider.one@example.com` |
| Provider | `demo.provider.two@example.com` |

Keep `.env` private; commit an `.env.example` containing placeholders, never local credentials.

## Tests and CI

The current suite has four integration tests using Vitest and Supertest. It runs against a separate PostgreSQL test database configured in `.env.test`. Keep the test database separate from your development database.

```powershell
pnpm test:db:migrate
pnpm test
```

GitHub Actions runs the backend checks on pushes and pull requests using a PostgreSQL service. The workflow installs dependencies, generates Prisma Client, applies migrations, runs integration tests, builds the TypeScript API, and runs linting.

Available scripts:

| Script | Purpose |
| --- | --- |
| `pnpm dev` | Run the API in watch mode |
| `pnpm build` | Compile TypeScript |
| `pnpm start` | Run the compiled API |
| `pnpm test` | Run integration tests |
| `pnpm test:watch` | Run tests in watch mode |
| `pnpm test:db:migrate` | Apply migrations to the test database |
| `pnpm db:seed` | Add or refresh sample data |
| `pnpm lint` | Lint source files |
| `pnpm format` | Format TypeScript source files |

## Optional Docker Compose setup

Docker Compose is for reviewers or developers who want the database and API in containers. You do not need to run it to use the local PostgreSQL setup above.

Copy the example environment file, then start the services:

```powershell
Copy-Item .env.docker.example .env.docker
docker compose --env-file .env.docker up --build
```

Compose starts PostgreSQL, applies migrations, seeds sample data, and then starts the API. The API is available on port `4000`; the containerized PostgreSQL is published on port `5433` to avoid colliding with a local PostgreSQL server on port `5432`.

Stop the services with:

```powershell
docker compose --env-file .env.docker down
```

The local `.env.docker` file should be ignored by Git. Commit `.env.docker.example` so clones have a safe template.

## CI and container flow

```mermaid
flowchart TD
  clone["Clone repository"] --> compose["Optional: Docker Compose"]
  compose --> pg["PostgreSQL container<br/>host port 5433"]
  pg --> init["Migration and seed job"]
  init --> api["API container<br/>port 4000"]

  push["Push or pull request"] --> actions["GitHub Actions"]
  actions --> testpg["Temporary PostgreSQL service"]
  testpg --> checks["Migrate, test, build, lint"]
```