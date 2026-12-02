# Contributing to scalric-admin

Thank you for helping build Scalric. This guide explains how to set up, how we work, and what a good change looks like.

## Contents

- [Before you start](#before-you-start)
- [Local setup](#local-setup)
- [Branch workflow](#branch-workflow)
- [Commit messages](#commit-messages)
- [Pull requests](#pull-requests)
- [Code standards](#code-standards)
- [Reporting bugs and requesting features](#reporting-bugs-and-requesting-features)
- [Secrets](#secrets)

## Before you start

- This is a **private, proprietary** repository. Only authorised team members may contribute.
- Read the [README](README.md) first.
- For anything large, agree the approach before you start so work is not wasted.

## Local setup

```bash
nvm use                       # Node 22, pinned in .nvmrc
npm ci                        # installs both apps (npm workspaces)
cp .env.example .env.local    # one file at the repo root
npm run dev:backend           # http://localhost:5000/admin-api/health
npm run dev:frontend          # http://localhost:5173
```

Run `npm run validate` before every push. It runs lint, type check, format check, tests and the build for both apps.

## Branch workflow

```text
kaif-dev ──▶ development ──▶ staging ──▶ main
```

1. Work on your personal branch (for example `kaif-dev`), or on a short-lived `feat/…`, `fix/…` or `docs/…` branch cut from `development`.
2. Keep each pull request small and focused on one purpose.
3. Open the pull request into `development`. Promote to `staging` and then `main` one step at a time.
4. **Never push directly** to `development`, `staging` or `main`.

The full model, including hotfixes and the `version/3` branch, is in [docs/BRANCHING.md](docs/BRANCHING.md).

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): short summary`.

| Type       | Use for                                                 |
| ---------- | ------------------------------------------------------- |
| `feat`     | A new feature or endpoint                               |
| `fix`      | A bug fix                                               |
| `docs`     | Documentation only                                      |
| `refactor` | Code change that neither fixes a bug nor adds a feature |
| `perf`     | A performance improvement                               |
| `test`     | Adding or fixing tests                                  |
| `build`    | Build system or dependency changes                      |
| `chore`    | Maintenance and tooling                                 |

Rules: use the imperative mood ("add", not "added"), keep the first line under 72 characters, and explain the reason in the body when it is not obvious.

## Pull requests

Describe **what changed and why**, and how to test it. Your pull request is ready when:

- [ ] `npm run validate` passes (lint, typecheck, format, tests, build)
- [ ] New behaviour is covered by tests where practical
- [ ] No secrets, keys or real `.env` values are included
- [ ] The README or docs are updated if behaviour or setup changed

Reviewers look at correctness, security, performance and consistency with the rules below.

## Code standards

- **TypeScript strict.** Avoid `any`. If it is unavoidable, add a comment saying why.
- **No direct database access.** The admin backend calls `scalric-api` only. Never add a database client here.
- **Roles are enforced on the server.** Hiding a button is not security. Check the role in the backend for every action.
- **Audit everything that changes data.** Who, what, from where, when.
- **Generated types.** API types come from the generated `@scalric/api-client`, never hand-written.
- **Accessible UI.** Keyboard operable, visible focus, labelled form fields, 4.5:1 contrast.
- **Personal data** (applications, leads) is shown only to roles that need it and is never written to logs.

## Reporting bugs and requesting features

Open a GitHub issue and include what you expected, what happened, steps to reproduce, and any logs or screenshots with personal data removed.

**Security problems must not be filed as public issues.** See [SECURITY.md](SECURITY.md).

## Secrets

Never commit secrets, keys, tokens or real `.env` files. Use `.env.example` to document variable names only. If a secret is committed by mistake, tell the repository owner immediately so it can be rotated. Removing it in a later commit is not enough.
