# NotePulse Frontend

The web app for NotePulse: sign up, log in, manage private notes, read and write public posts, and (for admins) manage users and view all notes and interest groups.

Built with Next.js 16 (App Router), React 19, TypeScript, [Mantine](https://mantine.dev) for the UI, and Axios for the API.

## Screens

| Screen          | Who       | What it does                                                        |
| --------------- | --------- | ------------------------------------------------------------------- |
| Log in/Register | everyone  | Email and password. Register picks interests from the server list.  |
| My notes        | user      | Create, edit, delete own notes. Paginated list.                     |
| Posts           | user      | Write a post, read the public feed, open a user's posts.            |
| Admin > Users   | admin     | Create, edit (name, email, role, interests, password), delete users |
| Admin > Notes   | admin     | Read every note with its owner. Paginated.                          |
| Admin > Groups  | admin     | Users grouped by interest (from the backend aggregation).           |

## System design

```mermaid
flowchart TB
  subgraph Next["Next.js app"]
    P[app/page.tsx<br/>session check]
    L[AppLayout<br/>header + tabs]
    F[Feature panels<br/>notes, posts, admin]
    H[lib/usePagedList<br/>one paging hook]
    A[lib/api.ts<br/>Axios, token, errors]
    RW[next.config.ts<br/>rewrite /api/v1]
  end
  BE[(Backend API)]

  P --> L --> F
  F --> H --> A
  A -->|/api/v1| RW -->|BACKEND_URL| BE
```

Key decisions:

- **Same-origin API calls.** `next.config.ts` rewrites `/api/v1/*` to the backend, so the browser never makes a cross-origin request.
- **One paging hook.** `usePagedList(url)` loads any list endpoint, handles the page state, and steps back when a page becomes empty after a delete. Every list uses it.
- **Feature folders.** Each feature (`auth`, `notes`, `posts`, `admin`) owns its components. Shared pieces are in `components/common`.
- **Forms match the server.** Interest choices come from `/auth/interests`, so the form always matches the backend list.
- **Errors in one place.** `errorMessage()` turns Axios or backend errors into one readable line, shown as a Mantine notification.

## Structure

```
Frontend/
  app/
    layout.tsx          Mantine styles, colour scheme script
    providers.tsx       MantineProvider, modals, notifications, theme
    page.tsx            restores the session, shows login or the app
  components/
    auth/               AuthForm
    layout/             AppLayout (header and tabs)
    notes/              NotesPanel, NoteForm
    posts/              PostsPanel, PostForm, PostFeed
    admin/              AdminPanel, UsersSection, UserForm, NotesSection, GroupsSection
    common/             ListPagination (one pager for every list)
  lib/
    api.ts              Axios instance, token store, error text, date format
    usePagedList.ts     paginated loading hook
    types.ts            API types (mirror the backend responses)
  next.config.ts        /api/v1 rewrite to the backend
  postcss.config.mjs    Mantine PostCSS preset
```

## Run locally

Requires Node.js 20.9 or newer, and the backend running (see the [root README](../README.md#run-locally)).

```bash
cd Frontend
npm install
cp .env.example .env     # set BACKEND_URL if the backend is not on localhost:5000
npm run dev              # http://localhost:3000
```

| Command             | What it does                  |
| ------------------- | ----------------------------- |
| `npm run dev`       | Development server            |
| `npm run build`     | Production build              |
| `npm start`         | Serve the production build    |
| `npm run typecheck` | Type-check without building   |

## Configuration

| Variable      | Default                 | Purpose                                          |
| ------------- | ----------------------- | ------------------------------------------------ |
| `BACKEND_URL` | `http://localhost:5000` | Backend base address, without `/api/v1`          |

The variable is read on the server (in `next.config.ts`), so it is never exposed to the browser.

## UI

Screens use Mantine components: app header and layout, `Tabs`, `Table`, `Modal`, `Chip`, `Pagination`, `Notifications` and `modals.openConfirmModal` for confirmations. Light and dark mode follow the system setting. New screens should use Mantine components rather than custom-styled markup.
