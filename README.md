# Opfico Network

Liquidity infrastructure for prediction markets — monorepo with a shared UI system.

## Apps

| Package | Stack | Purpose |
|---|---|---|
| `@opfico/website` | **Next.js** (SEO) | Main marketing site + product sub-pages |
| `@opfico/liquidity-manager` | Vite + React | Operator app (auth UI) |
| `@opfico/liquidity-protocol` | Vite + React | Market maker app (shell; auth UI next) |
| `@opfico/docs` | Vite + React | Guides, thesis, help (shared `@opfico/ui`) |
| `@opfico/insights` | Vite + React | Blogs, case studies, education (shared `@opfico/ui`) |

## Packages

- `@opfico/ui` — shared design tokens, auth layout, and form primitives (custom CSS)

## Develop

```bash
npm install
npm run dev:website    # http://localhost:3000  (Next.js lander)
npm run dev:manager    # http://localhost:5173  (Vite app)
npm run dev:protocol   # http://localhost:5174  (Vite app)
npm run dev:docs       # http://localhost:5175  (Vite docs)
npm run dev:insights   # http://localhost:5176  (Vite insights)
```

### Marketing site routes

- `/` — Opfico home
- `/liquidity-manager` — Liquidity Manager product page → launches manager app
- `/liquidity-protocol` — Liquidity Protocol product page → launches protocol app

Launch URLs are configured via:

- `NEXT_PUBLIC_MANAGER_APP_URL` (default `http://localhost:5173`)
- `NEXT_PUBLIC_PROTOCOL_APP_URL` (default `http://localhost:5174`)
- `NEXT_PUBLIC_DOCS_APP_URL` (default `http://localhost:5175`)
- `NEXT_PUBLIC_INSIGHTS_APP_URL` (default `http://localhost:5176`)

### Liquidity Manager auth routes

- `/login` — Secure Authentication
- `/signup` — Create Account
- `/verify-email` — Verify Your Email
- `/recovery` — Account Recovery
- `/profile-setup` — Profile Setup
