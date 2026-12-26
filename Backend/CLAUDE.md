# NotePulse Backend

Express 4, TypeScript, MongoDB (Mongoose 9), Zod 3, JWT. Endpoints, indexes and settings: [README.md](README.md).

## Commands

Run from `Backend/` with Node 22 (`nvm use`).

- `npm run dev`: start on :5000 with auto restart
- `npm run typecheck`: run after every change
- `npm run build`: compile to `dist/`

There is no automated test suite. Check behaviour with `postman.json` or `curl`.

## Layers

`routes → controller → service → model`

- Services hold the logic and queries. They never touch `req` or `res`.
- Controllers wrap handlers in `catchAsync`, call one service, and reply with `sendResponse`. They never touch models.
- Throw `ApiError(httpStatus.X, "message")` for expected failures. `globalErrorHandler` formats every error.
- Only `src/config/index.ts` reads `process.env`. A new setting goes there, in `.env.example`, and in the README table.

## Adding a module

Use `src/app/modules/user/` as the reference module.

1. Create `src/app/modules/<name>/` with `<name>.interface.ts`, `.model.ts`, `.validation.ts`, `.service.ts`, `.controller.ts`, `.routes.ts`.
2. Register the router in `src/app/routes/index.ts`.
3. Add its response type to `Frontend/lib/types.ts`, then build the screen (see `Frontend/CLAUDE.md`).
4. Add the endpoints to `README.md` and `postman.json`.

## Rules

- Protect routes with `auth()` or `auth(UserRole.ADMIN)`. It sets `req.user = { id, role }`, with the role read from the database.
- Validate bodies with `validateRequest(schema)`. Zod strips unknown keys, and services still copy only the fields they store.
- Take the owner from `req.user.id`, never from the body. Return 404, not 403, for someone else's note.
- Paginate every list with `getPagination` and `buildMeta`.
- Declare indexes with `schema.index()`, only for a query that needs one.
- Declare fixed paths such as `/all` before `/:id`.
- Change passwords by setting the field and calling `save()`. `findOneAndUpdate` skips the hashing hook.
- Keep Zod on v3 syntax (`required_error`, `errorMap`).

## Data safety

`Backend/.env` points at a hosted MongoDB cluster, not a local one. Do not run seeds, bulk writes or deletes against it unless the user asks. Never print or commit `.env`.
