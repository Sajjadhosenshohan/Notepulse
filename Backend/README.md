# NotePulse Backend

Secure note-taking REST API. A single **monolith** Express service in TypeScript, backed by MongoDB through Mongoose.

- JWT authentication, bcrypt password hashing, role-based access (`user`, `admin`)
- Every list endpoint is paginated and indexed
- Two aggregation pipelines: users grouped by interest, and a user's posts through `$lookup`
- Hardened defaults: Helmet, CORS allow-list, body size limits, NoSQL-injection filtering, pinned JWT algorithm, per-IP rate limits, graceful shutdown

## Contents

1. [Project structure](#project-structure)
2. [Request flow](#request-flow)
3. [System design](#system-design)
4. [Database design](#database-design)
5. [Indexes](#indexes)
6. [Aggregations](#aggregations)
7. [Roles and permissions](#roles-and-permissions)
8. [API endpoints](#api-endpoints)
9. [Setup](#setup)
10. [Environment variables](#environment-variables)
11. [Security](#security)
12. [Scaling](#scaling)

## Project structure

```
Backend/
  src/
    server.ts                 start HTTP server, connect DB, graceful shutdown
    app.ts                    Express app: security middleware, routes, errors
    config/index.ts           the only place that reads process.env
    app/
      routes/index.ts         mounts every module under /api/v1
      DB/index.ts             connection pool, sanitizeFilter, super-admin seed
      middlewares/            auth, rate limiter, request validation, error handler
      modules/                one folder per feature, same 5 files each:
        auth/                 register, login, profile
        user/                 admin user management, interest groups
        note/                 private notes
        post/                 public posts, user posts aggregation
    errors/                   ApiError and mappers for Zod, Mongoose and duplicate-key errors
    shared/                   catchAsync, sendResponse, pagination, JWT helpers
    interfaces/               shared TypeScript types
  postman.json                Postman collection for every endpoint
  .env.example                documented settings (copy to .env)
```

Each module follows the same layout, so a new feature is a copy of an existing one:

```
<feature>.interface.ts   TypeScript types
<feature>.model.ts       Mongoose schema and indexes
<feature>.validation.ts  Zod schemas for request input
<feature>.service.ts     business logic and database queries (no req/res here)
<feature>.controller.ts  HTTP in and out, calls the service
<feature>.routes.ts      URL, middleware chain, controller
```

Layering rule: routes → controllers → services → models. Services never touch `req` or `res`, and controllers never touch models.

## Request flow

```mermaid
flowchart LR
  C[Client] --> H[Helmet + CORS + JSON parser]
  H --> R[Rate limiter]
  R --> DB[(Connection check)]
  DB --> RT{Route}
  RT --> A[auth middleware<br/>verify JWT, load role]
  A --> V[Zod validation]
  V --> CT[Controller]
  CT --> S[Service]
  S --> M[(MongoDB)]
  S --> CT
  CT --> OK[sendResponse]
  RT -. error .-> E[Global error handler]
  S -. error .-> E
  E --> C
```

## System design

```mermaid
flowchart TB
  subgraph Clients
    W[Web frontend]
    P[Postman / other services]
  end
  subgraph Monolith["NotePulse API (stateless Node.js processes)"]
    direction TB
    L1[Process 1]
    L2[Process 2]
    LN[Process N]
  end
  LB[Load balancer / reverse proxy<br/>TLS, TRUST_PROXY=1]
  subgraph Data["MongoDB replica set"]
    PR[(Primary)]
    S1[(Secondary)]
    S2[(Secondary)]
  end

  W --> LB
  P --> LB
  LB --> L1 & L2 & LN
  L1 & L2 & LN -->|pool per process| PR
  PR -. replication .-> S1 & S2
```

Key points:

- **Stateless processes.** No sessions in memory. The JWT carries the user ID, and the role is read from the database, so any process can serve any request. Add processes behind the load balancer to scale out.
- **Connection pool per process.** `MONGO_MAX_POOL_SIZE` caps connections, so N processes × pool size must stay under the database limit.
- **Reads go to indexes.** Every list and lookup is served by an index (see below), so response time does not grow with collection size.
- **Rate limits per IP** protect the API and, more strictly, the login and register routes against brute force.

## Database design

```mermaid
erDiagram
  USER ||--o{ NOTE : owns
  USER ||--o{ POST : writes

  USER {
    ObjectId _id PK
    string name
    string email "unique, lowercase"
    string password "bcrypt hash, never returned"
    string role "user | admin"
    string[] interests "from fixed list, max 20"
    date createdAt
    date updatedAt
  }
  NOTE {
    ObjectId _id PK
    ObjectId owner FK
    string title "max 200"
    string content "max 10000"
    date createdAt
    date updatedAt
  }
  POST {
    ObjectId _id PK
    ObjectId user FK
    string title "max 200"
    string body "max 5000"
    date createdAt
    date updatedAt
  }
```

Design decisions:

- Notes and posts are separate collections, so a large note history never bloats the user document.
- Users reference nothing; notes and posts reference their owner by `ObjectId`. This keeps user documents small and lets each collection be indexed for its own queries.
- Interests are an array on the user, limited to a fixed list, so the interest group-by stays clean.
- Passwords are hashed in a `pre("save")` hook and excluded from queries with `select: false`.

## Indexes

Every index is declared with `schema.index()` in its model file. No index exists unless a query below needs it.

| Collection | Index                  | Supports                                                             |
| ---------- | ---------------------- | -------------------------------------------------------------------- |
| `users`    | `{ email: 1 }` unique  | login lookup, duplicate-email protection                             |
| `users`    | `{ createdAt: -1 }`    | admin user list (newest first, paginated)                            |
| `notes`    | `{ owner: 1, createdAt: -1 }` | a user's own notes list, newest first (filter and sort in one index) |
| `notes`    | `{ createdAt: -1 }`    | admin list of all notes                                              |
| `posts`    | `{ user: 1, createdAt: -1 }` | a user's posts through the `$lookup`, newest first                 |
| `posts`    | `{ createdAt: -1 }`    | public feed, newest first                                            |

Reads by ID (`GET /users/:id`, `GET /notes/:id`, `GET /auth/me`) use the built-in `_id` index. The interest group-by reads every user once, so it needs no extra index.

## Aggregations

**1. Users grouped by interest** (`GET /api/v1/users/interests`, admin). One `User.aggregate()` call:

```
$unwind "$interests"  →  $group by interest (count, users)  →  $sort count desc
  →  $facet { groups: [$skip, $limit], total: [$count] }
```

`$facet` returns the page and the total in the same round trip.

**2. A user's posts** (`GET /api/v1/posts/user/:userId`). One `User.aggregate()` call with a `$lookup` into `posts`:

```
$match { _id }  →  $lookup posts (pipeline: $match on user via $expr, $facet { page, total })
  →  $project { author name, posts, total }
```

The `$expr` match on `user` uses the `{ user, createdAt }` index. An unknown user returns `404`.

## Roles and permissions

| Capability                                   | user | admin |
| -------------------------------------------- | :--: | :---: |
| Register, log in, view own profile           |  ✓   |   ✓   |
| Create, list, view, update, delete own notes |  ✓   |   ✓   |
| Create posts, read the public feed           |  ✓   |   ✓   |
| View any single note                         |      |   ✓   |
| List all notes                               |      |   ✓   |
| List, view, create, update, delete users     |      |   ✓   |
| View users grouped by interest               |      |   ✓   |

- New accounts always get the `user` role. Registration ignores any `role` field.
- An admin cannot change their own role or delete their own account, so the system always keeps an admin.
- A note that belongs to someone else returns `404`, so note IDs cannot be probed.

## API endpoints

Base path: `/api/v1`. Send the token as `Authorization: Bearer <token>`.

All list endpoints accept `?page=1&limit=10` (`limit` max 50) and return `meta: { page, limit, total }`.

| Method | Path                    | Access | Description                              |
| ------ | ----------------------- | ------ | ---------------------------------------- |
| GET    | `/health`               | public | Liveness check                           |
| POST   | `/auth/register`        | public | Create account, returns token            |
| POST   | `/auth/login`           | public | Log in, returns token                    |
| GET    | `/auth/interests`       | public | The fixed interest list                  |
| GET    | `/auth/me`              | user   | Own profile                              |
| GET    | `/users`                | admin  | List users                               |
| GET    | `/users/interests`      | admin  | Users grouped by interest (aggregation)  |
| POST   | `/users`                | admin  | Create user (any role)                   |
| GET    | `/users/:id`            | admin  | Get user                                 |
| PATCH  | `/users/:id`            | admin  | Update user                              |
| DELETE | `/users/:id`            | admin  | Delete user                              |
| POST   | `/notes`                | user   | Create note                              |
| GET    | `/notes`                | user   | List own notes                           |
| GET    | `/notes/all`            | admin  | List all notes                           |
| GET    | `/notes/:id`            | owner or admin | Get note                         |
| PATCH  | `/notes/:id`            | owner  | Update note                              |
| DELETE | `/notes/:id`            | owner  | Delete note                              |
| POST   | `/posts`                | user   | Create post                              |
| GET    | `/posts`                | public | Public feed                              |
| GET    | `/posts/user/:userId`   | public | A user's posts (aggregation)             |

Responses share one shape:

```json
{ "success": true, "message": "Notes retrieved successfully", "meta": { "page": 1, "limit": 10, "total": 23 }, "result": [] }
```

Errors:

```json
{ "success": false, "message": "Validation failed", "errorMessages": [{ "path": "email", "message": "A valid email is required" }] }
```

## Setup

Requirements: Node.js 20.19 or newer (Mongoose 9 requires it), and MongoDB 6 or newer (local or Atlas).

```bash
cd Backend
npm install
cp .env.example .env     # then edit values (JWT_SECRET, MONGO_URI, SUPER_ADMIN_*)
npm run dev              # development, restarts on change
```

Production:

```bash
npm run typecheck
npm run build
NODE_ENV=production npm start
```

The first admin is created at startup from `SUPER_ADMIN_*`, only when no admin exists. Indexes are created automatically when the app connects.

Testing: import `postman.json` into Postman, set `adminPassword` to your `SUPER_ADMIN_PASSWORD`, then run the folders in order.

## Environment variables

| Variable                     | Required | Default       | Purpose                                              |
| ---------------------------- | -------- | ------------- | ---------------------------------------------------- |
| `MONGO_URI`                  | yes      | —             | MongoDB connection string                            |
| `JWT_SECRET`                 | yes      | —             | Signing key, at least 32 characters                  |
| `JWT_EXPIRES_IN`             | no       | `1d`          | Token lifetime                                       |
| `PORT`                       | no       | `5000`        | HTTP port                                            |
| `NODE_ENV`                   | no       | `development` | `production` hides internal error details            |
| `MONGO_MAX_POOL_SIZE`        | no       | `50`          | Max connections per process                          |
| `MONGO_MIN_POOL_SIZE`        | no       | `5`           | Connections kept warm per process                    |
| `BCRYPT_SALT_ROUNDS`         | no       | `12`          | bcrypt cost factor                                   |
| `CORS_ORIGINS`               | no       | empty         | Comma-separated allowed origins                      |
| `TRUST_PROXY`                | no       | `0`           | Proxies in front of the app, for correct client IPs  |
| `API_RATE_WINDOW_MINUTES`    | no       | `1`           | Window for the global limit                          |
| `API_RATE_MAX_REQUESTS`      | no       | `300`         | Requests per window per IP                           |
| `AUTH_RATE_WINDOW_MINUTES`   | no       | `15`          | Window for login and register                        |
| `AUTH_RATE_MAX_REQUESTS`     | no       | `20`          | Attempts per window per IP                           |
| `SUPER_ADMIN_NAME`           | no       | `Super Admin` | Name of the seeded admin                             |
| `SUPER_ADMIN_EMAIL`          | no       | —             | Seeded admin email (seed skipped if unset)           |
| `SUPER_ADMIN_PASSWORD`       | no       | —             | Seeded admin password, at least 8 characters         |

## Security

| Threat                         | Control                                                                 |
| ------------------------------ | ----------------------------------------------------------------------- |
| Password leak                  | bcrypt hashing, `select: false`, never serialized                      |
| Account enumeration            | Same error for unknown email and wrong password                         |
| Brute force                    | Strict per-IP limit on login and register                               |
| Token forgery / `alg: none`    | HS256 pinned on sign and verify, secret ≥ 32 chars                      |
| Stale privileges               | Role read from the database on every request, not trusted from the token |
| NoSQL injection                | `sanitizeFilter`, plus Zod validation that rejects object values       |
| Mass assignment                | Zod strips unknown fields; `role` cannot be set at registration         |
| IDOR on notes                  | Ownership checked in the query, other users get `404`                   |
| Oversized payloads             | JSON and form bodies limited to 10 KB                                   |
| Information leaks              | Helmet headers; 500 details hidden in production                        |

Trade-offs to know about:

- The per-request role lookup costs one indexed read per authenticated request. For very high traffic, cache the role in Redis with a short TTL.
- The rate limiter stores counters in memory per process. With several processes, use a shared store (for example Redis) so limits apply across all of them.

## Scaling

- **Scale out:** run several processes behind a load balancer, set `TRUST_PROXY` to the number of proxies, and size `MONGO_MAX_POOL_SIZE` so the total stays within the database's connection limit.
- **Read load:** the list endpoints are indexed and capped at 50 items. Add MongoDB read replicas for admin reporting if needed.
- **Hot paths:** the public feed (`{ createdAt: -1 }`) and the user-posts aggregation are the first candidates for caching.
- **Growth:** the modular layout lets a module be split into its own service later, since modules only talk through their services.
- **Operations:** `SIGINT`/`SIGTERM` stop accepting requests, finish in-flight ones, and close the database connection.
