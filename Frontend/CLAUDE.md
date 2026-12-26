# NotePulse Frontend

Next.js 16 (App Router), React 19, TypeScript, Mantine 9, Axios. Screens and design notes: [README.md](README.md).

@AGENTS.md

## Commands

Run from `Frontend/` with Node 22 (`nvm use`). The backend must be running on :5000.

- `npm run dev`: start on :3000
- `npm run typecheck`: run after every change
- `npm run build`: production build

## Structure

- `app/`: layout, providers, and `page.tsx`, which restores the session and shows login or the app
- `components/<feature>/`: one folder per feature (`auth`, `notes`, `posts`, `admin`)
- `components/common/`: shared pieces
- `lib/api.ts`: Axios instance, token store, `errorMessage`
- `lib/usePagedList.ts`: loads any paginated endpoint
- `lib/types.ts`: API types, which must match the backend responses

## How a backend module reaches the screen

The users module is the reference:

| Step | File |
| ---- | ---- |
| Endpoint | `Backend/src/app/modules/user/user.routes.ts` (`/api/v1/users`) |
| Type | `User` in `lib/types.ts` |
| List, delete | `components/admin/UsersSection.tsx` with `usePagedList<User>("/users")` |
| Create, edit | `components/admin/UserForm.tsx` with `api.post` and `api.patch` |
| Navigation | a tab in `components/admin/AdminPanel.tsx` or `components/layout/AppLayout.tsx` |

Build a new feature in the same order.

## Rules

- Call the backend only through `api` from `lib/api.ts`, with paths relative to `/api/v1`. `next.config.ts` forwards them to `BACKEND_URL`.
- Responses are `ApiEnvelope<T>`: the data is in `data.result`, paging in `data.meta`.
- Lists use `usePagedList` and `ListPagination`. Call `reload()` after a create, update or delete.
- Every list shows loading, empty and error states.
- Show errors with `errorMessage(err)` in a Mantine notification or `Alert`.
- Build UI from Mantine components. Do not add Tailwind or shadcn/ui.
- Components that use hooks or browser APIs start with `"use client"`.
- Hiding a tab by role is only for display. The backend enforces access.
