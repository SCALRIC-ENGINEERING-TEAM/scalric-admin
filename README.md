# scalric-admin

Admin application for Scalric: admin frontend and admin backend. Runs on its own domain with MFA, role-based access, IP allow-list/VPN and an audit log.

- **frontend/** — admin UI: page and post editors, review queue, jobs, leads, redirects, campaigns, users
- **backend/** — admin-only layer: sessions, role checks, audit views. Calls `scalric-api` admin endpoints; **no direct database access**.
- **Deploys to:** containers on a separate domain
- Shares `@scalric/ui`, `@scalric/config` and `@scalric/api-client` with the website.

## Roles

| Role | Can do |
| --- | --- |
| Author | Create/edit own drafts, submit for review |
| Editor | Edit any post or page, fix SEO fields, approve |
| Publisher | Publish, schedule, unpublish |
| HR | Create, edit, close jobs; view applications |
| Marketing | Ad landing pages and campaigns |
| SEO | Keyword map, redirects, schema |
| Admin | Everything, plus users and keys |

See `../Scalric_Website_Technical_Specification.pdf`.
