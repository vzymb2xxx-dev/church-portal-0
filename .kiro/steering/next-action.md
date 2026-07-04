---
inclusion: always
---

# Next Action Reminder

After completing any code change, always end your response with a "To see your changes" section that tells the user what to do next — assuming the dev server is already running.

## Frontend changes

```
**To see your changes:** The dev server is already running at http://localhost:5173 — just refresh the browser.
```

If the change requires a specific URL or interaction to reach, include it:

```
**To see your changes:** Go to http://localhost:5173/prayer-requests and refresh.
```

## Backend changes (Laravel inside Docker)

If a migration was applied:
```
**To see your changes:** Run `docker compose exec backend php artisan migrate`, then refresh the frontend.
```

If only PHP code changed (no migration):
```
**To see your changes:** Laravel auto-reloads — just refresh the frontend or re-call the API endpoint.
```

## Both frontend and backend changed

Combine the instructions, migration step first if needed.

## Rules

- Always include this section — never skip it.
- Keep it short: one or two lines max.
- No need to tell the user to start servers — assume they're already running.
- If the change is backend-only with no frontend visible effect (e.g. tests, config), say what to run to verify instead (e.g. `docker compose exec backend php artisan test --filter=...`).
