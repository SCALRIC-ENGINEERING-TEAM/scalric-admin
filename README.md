<div align="center">

### scalric-admin

**The Scalric admin application.**
Editors, review queue, jobs, leads, redirects, campaigns, users and roles, with multi-factor authentication and a full audit log.

![React](https://img.shields.io/badge/React-planned-61DAFB?logo=react&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A522-5FA04E?logo=nodedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![MFA](https://img.shields.io/badge/auth-MFA_required-2EA44F)
![RBAC](https://img.shields.io/badge/access-role--based-0A66C2)
![Audit log](https://img.shields.io/badge/audit-every_change-6F42C1)
![Status](https://img.shields.io/badge/status-planned-orange)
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
- [Planned structure](#planned-structure)
- [Branches and releases](#branches-and-releases)
- [Documentation](#documentation)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)

## About

`scalric-admin` is how the Scalric team runs the website without developers. Editors write and review content, HR manages jobs and applications, marketing builds ad landing pages, and the SEO role manages keywords and redirects.

It is a separate application, on its own domain, made of two parts:

| Part         | Role                                                                           |
| ------------ | ------------------------------------------------------------------------------ |
| `frontend/`  | The admin interface: editors, review queue, jobs, leads, redirects, users      |
| `backend/`   | A thin admin-only layer: sessions, role checks, audit views. Calls `scalric-api` |

## Status

Planned. The repository structure, security model and roles are defined; the frontend and backend scaffolds come in a later change.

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

| Area        | Capabilities                                                                 |
| ----------- | ---------------------------------------------------------------------------- |
| Content     | Write posts and pages, fix SEO fields, review, approve, publish and schedule |
| Jobs        | Create, edit, close and reopen jobs; see applications                        |
| Leads       | View demo, trial and contact leads with source and campaign                  |
| Redirects   | Create 301 and 410 redirects, bulk import, see hit counts                    |
| Campaigns   | Create ad campaigns and their landing pages from a template                  |
| Users       | Manage users, roles and service-account keys                                 |
| Audit       | See who did what, from where and when                                        |

## Roles and permissions

| Role      | Can do                                                         |
| --------- | -------------------------------------------------------------- |
| Author    | Create and edit own drafts, submit for review                  |
| Editor    | Edit any post or page, fix SEO fields, approve                 |
| Publisher | Publish, schedule, unpublish                                   |
| HR        | Create, edit and close jobs; view applications                 |
| Marketing | Create ad landing pages and campaigns                          |
| SEO       | Manage the keyword map, redirects and schema                   |
| Admin     | Everything, plus users and keys                                |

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

```bash
nvm use                       # Node 22, pinned in .nvmrc
cp .env.example .env.local    # then fill in values (never commit it)
```

On Windows PowerShell, use `Copy-Item .env.example .env.local`.

Install and run commands are added with the frontend and backend scaffolds.

## Environment variables

Documented in [`.env.example`](.env.example). Only that file is committed.

| Variable                          | Part     | Purpose                                         |
| --------------------------------- | -------- | ----------------------------------------------- |
| `ADMIN_PORT`                      | Backend  | Port for the admin backend                      |
| `SCALRIC_API_URL`                 | Backend  | Base URL of `scalric-api`                       |
| `SCALRIC_API_ADMIN_CLIENT_ID`     | Backend  | Service-account client id for calling the API   |
| `SCALRIC_API_ADMIN_CLIENT_SECRET` | Backend  | **Secret.** Service-account client secret       |
| `SESSION_SECRET`                  | Backend  | **Secret.** Signs session cookies               |
| `MFA_ISSUER`                      | Backend  | Name shown in authenticator apps                |
| `ADMIN_IP_ALLOWLIST`              | Backend  | Comma-separated allowed IPs or ranges           |
| `ADMIN_BACKEND_URL`               | Frontend | Where the frontend reaches the admin backend    |
| `SENTRY_DSN`                      | Both     | Error monitoring                                |

## Planned structure

```text
scalric-admin/
├── frontend/              admin interface (planned)
│   └── src/               editors, review queue, jobs, leads, redirects, users, campaigns
├── backend/               admin-only layer (planned)
│   └── src/               sessions, role checks, audit views, API proxy
└── docs/                  branching guide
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

| Document                               | What it covers                  |
| -------------------------------------- | ------------------------------- |
| [docs/BRANCHING.md](docs/BRANCHING.md) | Branch model and promotion      |
| [CONTRIBUTING.md](CONTRIBUTING.md)     | How to work on this repository  |
| [SECURITY.md](SECURITY.md)             | How to report a vulnerability   |

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. In short: work on your personal branch, follow Conventional Commits, never add direct database access, and open a pull request into `development`.

## Security

Do not open public issues for vulnerabilities. See [SECURITY.md](SECURITY.md) for private reporting.

## License

Copyright © 2026 Scalric. All rights reserved. Proprietary software: see [LICENSE](LICENSE).
