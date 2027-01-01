# Agshin Heybatli · Portfolio V2

React, TypeScript and Vite serve the public portfolio. Express and MongoDB handle projects, messages and admin sessions. The previous website is preserved at [8eac502](https://github.com/4gshin/personal-portfolio/tree/8eac502ca642503c8e74730b6a44d07b1f66c0a1).

## Local development

Use Node 22.12 or newer. Run npm ci, then npm run dev. The public page works with the five local projects when the API is unavailable. An empty database intentionally gives an empty archive. Create projects under /admin to populate a new staging database. The featured flag sorts entries first. Display order controls sorting within each group. Open a saved project by title to replace its cover.

To run the API, supply the server environment below and start npm run server in another terminal. Vite proxies /api to localhost port 5001. Set NODE_ENV=development only for local testing. Use a dedicated test database.

| Setting | Purpose |
| --- | --- |
| MONGODB_URI | Database connection string |
| ADMIN_USER | Single administrator account |
| ADMIN_PASSWORD_HASH | bcrypt hash of the administrator password |
| ADMIN_TOTP_SECRET | Private random 20-byte key encoded as 32 Base32 characters. Enroll the same key in an authenticator with SHA-1, six digits and a 30-second period |
| FRONTEND_ORIGINS | Comma-separated exact frontend origins without trailing slashes. Local default is http://localhost:5173 |
| TRUST_PROXY_HOPS | Defaults to zero. Set only after verifying the proxy path and blocking direct origin access |
| TURNSTILE_SECRET | Server secret for the contact widget. Required outside development |

Keep these values in the server secret store. Never commit them or give them a VITE_ prefix.

## Frontend settings

- VITE_V2_API_URL defaults to /api. Use a same-origin reverse proxy or a same-site HTTPS API. The Vercel configuration serves the frontend only. It does not start server.js. The optional API hostname in vercel.json is a placeholder. Update the CSP allowlist for the actual hostname before deploying.
- VITE_TURNSTILE_SITE_KEY is the public widget key. Configure the allowed hostname in Cloudflare. The server checks the contact action and hostname. Without a widget key the production contact form will be rejected.
- Keep staging API and database settings separate from production. The previous VITE_API_URL is deliberately ignored.

## Verification

Run npm run typecheck, node --test tests/*.test.js and npm run build. Check /, /projects and /admin. Test sign-in, session expiration, sign-out, project edits, cover replacement and contact delivery against staging before merging. Rate limits use process memory and need a shared store if multiple API instances run.

Messages go to the database. No outbound email service is configured. DNS, WAF and email authentication are separate from this repository.
