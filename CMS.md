# Portfolio Studio — email/password authentication

The admin page at /admin/ uses Netlify Identity and a same-origin Netlify Function. The email address is the user ID. There is no public registration or browser-side GitHub token field. Netlify Identity handles accounts, sessions, and password recovery. The function checks the server-verified admin role for every content read and write; it uses a server-only GitHub credential scoped to this repository.

## One-time hosting setup (site owner)

1. Open https://app.netlify.com/projects/boisterous-nougat-dd5cec/identity and enable Identity. Under registration select **Invite only**; keep email confirmation enabled.
2. Invite your own email under Identity > Users. Click the invitation email and choose a password (12 characters minimum). In the Identity user settings assign the **admin** role. Sign out/in after setting the role.
3. Create a fine-grained GitHub token restricted to Suryas2125/portfolio-ugc with Contents read/write. Set an expiration. In Netlify Project configuration > Environment variables set **CMS_GITHUB_TOKEN** to that token, scope **Functions** only and production deploy context only. Never put it in source, browser code, or chat. Rotate before expiration. This one-time service credential is not used by the CMS login screen.
4. Trigger a deploy from main. Netlify's repository build configuration runs npm test and npm run build, publishes dist and builds the function. Use an HTTPS deployment. Never manually publish the raw repository.
5. Open https://boisterous-nougat-dd5cec.netlify.app/admin/ and sign in using your email and password. Forgot password sends a recovery email; the link opens the new-password form. Password recovery emails are rate limited by Netlify. Default email links landing on the home page are routed to /admin/ automatically.

Public signups should stay disabled. Only accounts with the admin role can access the publishing function. Netlify manages password storage; do not add passwords to JSON. Hidden content remains publicly accessible in the GitHub repository. Media uploads are not supported; use public media URLs. GitHub publishing uses the content blob revision to reject stale writes.

## Tests and deployment verification

Run npm install, npm test, npm run build. The dist directory includes only public assets and the bundled admin UI; server source and node_modules are not served. Test the deployed admin login, invalid login, invite, password reset, sign-out, non-admin rejection, unauthorized API request and a harmless content edit/publish/restore. Identity requires a deployed Netlify project; local static preview cannot exercise live auth. For local visual preview run cd dist && node ../server.mjs. Review the Netlify deploy log before calling the rollout complete.
