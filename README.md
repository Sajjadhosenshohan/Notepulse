# NotePulse

A secure note-taking platform. Users keep private notes and publish public posts. Admins manage users, see every note, and view users grouped by interest.

- **Backend:** Node.js, Express 4, TypeScript, MongoDB with Mongoose, JWT, bcrypt, Zod
- **Frontend:** Next.js 16, React 19, TypeScript, Mantine UI, Axios

Backend details (endpoints, indexes, aggregation pipelines, security, scaling): [Backend/README.md](Backend/README.md)
Frontend details (screens, structure, configuration): [Frontend/README.md](Frontend/README.md)

## Contents

1. [Project structure](#project-structure)
2. [System design](#system-design)
3. [Database design](#database-design)
4. [Roles and permissions](#roles-and-permissions)
5. [Run locally](#run-locally)
6. [Environment variables](#environment-variables)
7. [Testing](#testing)
8. [Troubleshooting](#troubleshooting)

## Project structure

```
NotePulse/
  dev.sh       starts both apps
  CLAUDE.md    project guide for Claude Code (one more in each app)
  Backend/     REST API: modules, middleware, models, aggregations
    .env.example
    postman.json
  Frontend/    Web app: pages, screens, API client
    .env.example
```

## System design

The browser only talks to the Next.js server. Next.js forwards `/api/v1/*` to the backend, so the browser never makes a cross-origin call and the backend needs no CORS setup for the web app.

```mermaid
flowchart LR
  subgraph Browser
    UI[Mantine screens<br/>notes, posts, admin]
    TOK[(localStorage<br/>JWT)]
  end
  subgraph Next["Frontend server (Next.js)"]
    RW[/rewrite /api/v1/*/]
  end
  subgraph API["Backend (Express monolith)"]
    MW[Helmet, CORS, rate limit,<br/>JWT check, Zod validation]
    SVC[Services]
  end
  DB[(MongoDB)]

  UI -- "fetch /api/v1 (Axios)" --> RW
  TOK -. "Bearer token" .-> UI
  RW -- "BACKEND_URL" --> MW
  MW --> SVC --> DB
```

### Request lifecycle

1. The screen calls `api.get("/notes")` (Axios, base `/api/v1`). The token from `localStorage` is added as `Authorization: Bearer`.
2. Next.js rewrites the request to `BACKEND_URL/api/v1/notes`.
3. The backend applies security middleware, rate limits, verifies the JWT, loads the role from MongoDB, validates input with Zod, and runs the service.
4. The response is `{ success, message, meta, result }`. The screen shows the result, or a notification with the error message.

### Login and session

```mermaid
sequenceDiagram
  participant U as User
  participant F as Frontend
  participant B as Backend
  participant D as MongoDB
  U->>F: email + password
  F->>B: POST /api/v1/auth/login
  B->>D: find user by email (indexed)
  B->>B: bcrypt compare
  B-->>F: JWT (HS256, 1 day)
  F->>F: store token in localStorage
  F->>B: GET /api/v1/auth/me (on page load)
  B->>D: find user by id, read role
  B-->>F: profile, so the right tabs show
```

## Database design

```mermaid
erDiagram
  USER ||--o{ NOTE : owns
  USER ||--o{ POST : writes

  USER {
    ObjectId _id PK
    string name
    string email "unique"
    string password "bcrypt hash"
    string role "user or admin"
    string[] interests "fixed list"
  }
  NOTE {
    ObjectId _id PK
    ObjectId owner FK
    string title
    string content
  }
  POST {
    ObjectId _id PK
    ObjectId user FK
    string title
    string body
  }
```

| Collection | Indexes                                                               | Used by                                  |
| ---------- | --------------------------------------------------------------------- | ---------------------------------------- |
| `users`    | `{ email: 1 }` unique, `{ createdAt: -1 }`                            | login, admin user list                   |
| `notes`    | `{ owner: 1, createdAt: -1 }`, `{ createdAt: -1 }`                    | my notes, admin all notes                |
| `posts`    | `{ user: 1, createdAt: -1 }`, `{ createdAt: -1 }`                     | a user's posts, public feed              |

Each index is declared with `schema.index()` in its model. Aggregations: users grouped by interest (`$unwind`, `$group`, `$facet`), and a user's posts via `$lookup`. Details are in the [Backend README](Backend/README.md#indexes).

## Roles and permissions

| Capability                                   | user | admin |
| -------------------------------------------- | :--: | :---: |
| Register, log in, view own profile           |  ✓   |   ✓   |
| Create, list, view, update, delete own notes |  ✓   |   ✓   |
| Create posts, read the public feed           |  ✓   |   ✓   |
| View any note, list all notes                |      |   ✓   |
| List, create, update, delete users           |      |   ✓   |
| View users grouped by interest               |      |   ✓   |

New accounts are always `user`. The role cannot be set at registration. An admin cannot change their own role or delete their own account.

## Run locally

### 1. Prerequisites

- Node.js **20.19 or newer** (the backend uses Mongoose 9)
- MongoDB 6 or newer: a local server, or a free MongoDB Atlas cluster

### 2. Start MongoDB

Local option:

```bash
mongod --dbpath ./data            # or start the MongoDB service
```

Atlas option: copy the connection string into `MONGO_URI` in the next step.

### 3. Start the backend

```bash
cd Backend
npm install
cp .env.example .env              # Windows: copy .env.example .env
```

Open `Backend/.env` and set:

- `MONGO_URI`, for example `mongodb://127.0.0.1:27017/notepulse`
- `JWT_SECRET`, at least 32 characters. Generate one:
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `SUPER_ADMIN_EMAIL` and `SUPER_ADMIN_PASSWORD` for the first admin

```bash
npm run dev                       # http://localhost:5000
```

You should see `MongoDB connected` and `Super admin created successfully` on the first start.

### 4. Start the frontend

In a second terminal:

```bash
cd Frontend
npm install
cp .env.example .env
npm run dev                       # http://localhost:3000
```

`BACKEND_URL` in `Frontend/.env` must point to the backend (default `http://localhost:5000`).

After the first setup, `bash dev.sh` from the root starts both apps together with Node 22.

### 5. Try it

1. Open http://localhost:3000.
2. Log in with the `SUPER_ADMIN_*` account. You get the **Admin** tab.
3. Or click **Register**, pick some interests, and create notes and posts as a normal user.

### Commands

| Where    | Command           | What it does                      |
| -------- | ----------------- | --------------------------------- |
| Backend  | `npm run dev`     | Start with auto restart           |
| Backend  | `npm run typecheck` | Type-check without building     |
| Backend  | `npm run build`   | Compile to `dist/`                |
| Backend  | `npm start`       | Run the compiled server           |
| Frontend | `npm run dev`     | Start the dev server              |
| Frontend | `npm run build`   | Production build                  |
| Frontend | `npm start`       | Serve the production build        |
| Frontend | `npm run typecheck` | Type-check the frontend         |

## Environment variables

Each app has its own `.env.example`. Copy it to `.env` and keep real values out of git (`.env` is ignored).

| App      | Variable             | Example                               | Purpose                                 |
| -------- | -------------------- | ------------------------------------- | --------------------------------------- |
| Backend  | `MONGO_URI`          | `mongodb://127.0.0.1:27017/notepulse` | Database connection                     |
| Backend  | `JWT_SECRET`         | 48 random hex characters              | Signs tokens (at least 32 characters)   |
| Backend  | `CORS_ORIGINS`       | `http://localhost:3000`               | Allowed browser origins                 |
| Backend  | `SUPER_ADMIN_*`      | `admin@example.com`                   | First admin, created when none exists   |
| Frontend | `BACKEND_URL`        | `http://localhost:5000`               | Where `/api/v1` requests are forwarded  |

All backend settings, including rate limits and the connection pool, are listed in [Backend/README.md](Backend/README.md#environment-variables).

## Testing

- **API:** import `Backend/postman.json` into Postman. Set `adminPassword` to your `SUPER_ADMIN_PASSWORD`, then run the folders in order.
- **Type safety:** `npm run typecheck` in each app.

## Troubleshooting

| Symptom                                           | Fix                                                                 |
| ------------------------------------------------- | ------------------------------------------------------------------- |
| `Missing required environment variables`          | Create `Backend/.env` from `.env.example`                           |
| `JWT_SECRET must be at least 32 characters`       | Use a longer secret                                                 |
| `connect ECONNREFUSED 127.0.0.1:27017`            | MongoDB is not running, or `MONGO_URI` is wrong                     |
| `Node.js … Mongoose requires`                     | Upgrade Node.js to 20.19 or newer                                   |
| Frontend shows network errors                     | Start the backend, and check `BACKEND_URL` in `Frontend/.env`       |
| Admin login fails                                 | Check `SUPER_ADMIN_*`; the admin is created only if no admin exists |
| `EADDRINUSE`                                      | Port 5000 or 3000 is in use. Stop the other process or change `PORT` |
