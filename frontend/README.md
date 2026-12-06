# Bloom frontend

React and JavaScript frontend based on the Depi Figma project copy.

## Run locally

1. In this directory, run `pnpm install` and `pnpm dev`.
2. Open the local address printed by Vite. On the login screen, choose **Explore a preview of the app** to browse every screen without an API or database.
3. For real sign-in and goal persistence, also start the API on `http://localhost:5212`. API requests are proxied to the .NET API.

Build a production bundle with `pnpm build`.

Authentication and goal management use the current API outside preview mode. Habits, check-ins, friends, badge progress, and editable profile fields are stored in browser local storage until corresponding API endpoints are available. Preview mode uses sample goals and browser-local state.
