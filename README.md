<div align="center">

### scalric-admin

**The Scalric admin application.**
Editors, review queue, jobs, leads, redirects, campaigns, users and roles, with multi-factor authentication and a full audit log.

![React](https://img.shields.io/badge/React_19-Vite-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![MFA](https://img.shields.io/badge/auth-MFA_required-2EA44F)
![RBAC](https://img.shields.io/badge/access-role--based-0A66C2)
![Audit log](https://img.shields.io/badge/audit-every_change-6F42C1)
![Status](https://img.shields.io/badge/status-foundations-orange)
![License](https://img.shields.io/badge/license-proprietary-red)

`admin` · `dashboard` · `rbac` · `mfa` · `audit-log` · `cms` · `seo` · `typescript`

</div>

---

## Table of contents

- [About](#about)
- [Status](#status)
- [Architecture](#architecture)
- [What editors can do](#what-editors-can-do)
- [Roles and permissions](#roles-and-permissions)
- [Security model](#security-model)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [Project structure](#project-structure)
- [Branches and releases](#branches-and-releases)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## About

`scalric-admin` is how the Scalric team runs the website without developers. Editors write and review content, HR manages jobs and applications, marketing builds ad landing pages, and the SEO role manages keywords and redirects.

It is a separate application, on its own domain, made of two parts:

| Part        | Role                                                                             |
| ----------- | -------------------------------------------------------------------------------- |
| `frontend/` | The admin interface: editors, review queue, jobs, leads, redirects, users        |
| `backend/`  | A thin admin-only layer: sessions, role checks, audit views. Calls `scalric-api` |

## Status

| Area                                                                                       | State |
| ------------------------------------------------------------------------------------------ | ----- |
| Monorepo setup: workspaces, strict TypeScript, ESLint, Prettier                            | Done  |
| Frontend: Vite and React shell, feature areas registered, not indexable                    | Done  |
| Backend: NestJS skeleton, health check, security headers, validated environment, tests     | Done  |
| Login with authenticator code, signed sessions, request checks, in-memory audit log        | Done  |
| Inbox: contact messages, demo bookings, leads, event registrations, dashboard              | Done  |
| Roles and permissions checked on the server; users, temporary passwords, forced change     | Done  |
| Posts with review and approval, events, partners, redirects, campaigns, jobs, applications | Done  |
| Audit log saved through the API; session idle timeout; IP ranges; request limits           | Done  |
| Scalric One service account for drafts, file uploads, media library                        | Next  |

## Architecture

```text
Admin user ──▶ admin frontend ──▶ admin backend ──▶ scalric-api ──▶ Supabase PostgreSQL
                                   (sessions,        (all rules and
                                    role checks,      validation live
                                    audit views)      here, once)
```

- The admin backend has **no direct database access**. It calls `scalric-api`, so validation and rules live in one place.
- The website never talks to the admin. It only reads published data from the API.
- Types come from a generated client (`@scalric/api-client`), never written by hand.

## What editors can do

| Area      | Capabilities                                                                 |
| --------- | ---------------------------------------------------------------------------- |
| Content   | Write posts and pages, fix SEO fields, review, approve, publish and schedule |
| Jobs      | Create, edit, close and reopen jobs; see applications                        |
| Leads     | View demo, trial and contact leads with source and campaign                  |
| Redirects | Create 301 and 410 redirects, bulk import, see hit counts                    |
| Campaigns | Create ad campaigns and their landing pages from a template                  |
| Users     | Manage users, roles and service-account keys                                 |
| Audit     | See who did what, from where and when                                        |

## Roles and permissions

| Role      | Can do                                         |
| --------- | ---------------------------------------------- |
| Author    | Create and edit own drafts, submit for review  |
| Editor    | Edit any post or page, fix SEO fields, approve |
| Publisher | Publish, schedule, unpublish                   |
| HR        | Create, edit and close jobs; view applications |
| Marketing | Create ad landing pages and campaigns          |
| SEO       | Manage the keyword map, redirects and schema   |
| Admin     | Everything, plus users and keys                |

Roles are checked **on the server** for every action. Hiding a button is never the only protection.

## Security model

- Own domain, separate from the public website
- Email login with **multi-factor authentication**
- Role-based permissions on every action
- IP allow-list or VPN for the admin domain
- Every create, edit, publish and close is written to the audit log
- Personal data (applications, leads) visible only to the roles that need it
- Secrets only in the host's secret manager, never in the repository

See [SECURITY.md](SECURITY.md) for how to report a problem.

## Getting started

### Prerequisites

- **Node.js 22** or newer (pinned in `.nvmrc`)
- **Git**

### Install and run

```bash
nvm use                       # Node 22, pinned in .nvmrc
npm ci                        # installs both apps (npm workspaces)
cp .env.example .env.local    # one file at the repo root, shared by both apps
npm run dev:backend           # http://localhost:5000/admin-api/health
npm run dev:frontend          # http://localhost:5173
```

On Windows PowerShell, use `Copy-Item .env.example .env.local`. Run the two dev commands in separate terminals. The first backend compile can take about a minute.

### Scripts (run from the repository root)

| Command                | Description                                                           |
| ---------------------- | --------------------------------------------------------------------- |
| `npm run dev:frontend` | Start the admin interface with hot reload                             |
| `npm run dev:backend`  | Compile and run the admin backend with automatic restart              |
| `npm run build`        | Build both apps                                                       |
| `npm test`             | Run the backend tests                                                 |
| `npm run lint`         | ESLint across both apps. Must report zero problems                    |
| `npm run typecheck`    | TypeScript check for both apps                                        |
| `npm run format:check` | Check formatting (`npm run format` fixes it)                          |
| `npm run validate`     | Lint, typecheck, format check, tests and build. Run before every push |

## Environment variables

Documented in [`.env.example`](.env.example). Only that file is committed.

| Variable                          | Part     | Purpose                                       |
| --------------------------------- | -------- | --------------------------------------------- |
| `ADMIN_PORT`                      | Backend  | Port for the admin backend                    |
| `SCALRIC_API_URL`                 | Backend  | Base URL of `scalric-api`                     |
| `SCALRIC_API_ADMIN_CLIENT_ID`     | Backend  | Service-account client id for calling the API |
| `SCALRIC_API_ADMIN_CLIENT_SECRET` | Backend  | **Secret.** Service-account client secret     |
| `SESSION_SECRET`                  | Backend  | **Secret.** Signs session cookies             |
| `MFA_ISSUER`                      | Backend  | Name shown in authenticator apps              |
| `ADMIN_IP_ALLOWLIST`              | Backend  | Comma-separated allowed IPs or ranges         |
| `VITE_ADMIN_BACKEND_URL`          | Frontend | Where the frontend reaches the admin backend  |
| `SENTRY_DSN`                      | Both     | Error monitoring                              |

## Project structure

```text
scalric-admin/
├── frontend/                      Vite + React 19 admin interface
│   ├── index.html                 noindex: the admin is never indexed
│   └── src/
│       ├── main.tsx  App.tsx      entry and application shell
│       ├── config/                frontend settings (only VITE_ variables)
│       ├── styles/                global styles and design tokens
│       └── features/              one folder per area, plus a registry of roles:
│                                  editors, review-queue, jobs, leads, redirects, campaigns, users
├── backend/                       NestJS admin-only layer
│   ├── src/
│   │   ├── main.ts                boot: security headers, /admin-api prefix, validation
│   │   ├── config/                environment validation (strict in production)
│   │   ├── health/                liveness check
│   │   └── modules/               sessions, role-checks, audit-views, api-proxy (empty, registered)
│   └── test/                      unit tests
├── docs/                          branching guide
├── eslint.config.mjs  tsconfig.base.json  .prettierrc
└── package.json                   npm workspaces: frontend, backend
```

## Branches and releases

| Branch        | Purpose                                | Environment     |
| ------------- | -------------------------------------- | --------------- |
| `main`        | Production. Always releasable          | Production      |
| `staging`     | Pre-production testing and sign-off    | Staging         |
| `development` | Integration of finished work           | Development     |
| `kaif-dev`    | Personal working branch                | Preview         |
| `version/3`   | Long-lived line for version 3 releases | None by default |

Work flows `kaif-dev → development → staging → main`. See [docs/BRANCHING.md](docs/BRANCHING.md).

## Documentation

| Document                               | What it covers                 |
| -------------------------------------- | ------------------------------ |
| [docs/BRANCHING.md](docs/BRANCHING.md) | Branch model and promotion     |
| [CONTRIBUTING.md](CONTRIBUTING.md)     | How to work on this repository |
| [SECURITY.md](SECURITY.md)             | How to report a vulnerability  |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. In short: work on your personal branch, follow Conventional Commits, never add direct database access, and open a pull request into `development`.

## Security

Do not open public issues for vulnerabilities. See [SECURITY.md](SECURITY.md) for private reporting.

## License

Copyright © 2026 Scalric. All rights reserved. Proprietary software: see [LICENSE](LICENSE).
