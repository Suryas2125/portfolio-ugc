# Portfolio CMS

The site remains static and dependency-free. Visit `/admin/` on the deployed website (or `http://127.0.0.1:8000/admin/` after running `node server.mjs` locally). The dashboard writes only `content/portfolio.json` to the `main` branch through GitHub's Contents API. The public site reads that file and retains the original layout. No database or CMS subscription is required.

## First-time sign-in

1. Sign into GitHub as the repository owner (or an authorized user with write access).
2. Open https://github.com/settings/personal-access-tokens/new and create a **fine-grained** personal access token. Choose an expiration, resource owner Suryas2125, only the portfolio-ugc repository, and repository permission **Contents: Read and write** (Metadata read is automatic). Do not grant additional permissions.
3. Copy the token into the password field of your own HTTPS portfolio's /admin/ page. Never paste it into a chat, commit, or share it. The token stays in tab memory and is discarded on disconnect/reload. This is token-based authentication, not an OAuth login or server-side user management. Revoke the token in GitHub if compromised.
4. Edit Profile, Works, or Events. Add, edit, remove, reorder and hide videos. Publish changes commits JSON to GitHub. A Git-connected Netlify deployment should redeploy automatically; for manual deployments redeploy the updated repository yourself.

## Media

Google Drive videos must be accessible to anyone with the link. YouTube and direct HTTPS MP4 links are also supported. Other HTTPS video links open in a new tab. Use public thumbnail/portrait image URLs or existing assets/ paths; this editor does not upload media files. For Drive thumbnails use https://drive.google.com/thumbnail?id=FILE_ID&sz=w600 . Existing large MP4 files are Git LFS pointers in GitHub's normal API; Drive playback avoids reliance on LFS materialization. The original portrait is large; replace its URL with an optimized image when available.

Hidden entries are **not private drafts**: this repository and JSON are public. Do not put confidential content or credentials in it. On a JSON fetch/validation failure the page displays the original embedded fallback content. The fallback is not updated by CMS edits and is intended for availability, not privacy. The new event labels are placeholders pending your confirmation of their exact names.

## Local checks

Run `node --test tests/content.test.mjs` and `node server.mjs`. Open the site and /admin/ in a browser. Check mobile navigation, filters, video lightbox and escape, and test publishing only when ready to change the public content. Verify the GitHub commit and Netlify deploy afterward.

For production use, serve the site over HTTPS and restrict the token to this one repository. The admin uses no third-party scripts and no persistent token storage. GitHub itself enforces repository permissions. The page is public but writes require a valid token. A compromised same-origin website could still access credentials during a session; use a short-lived restricted token and keep the site code trusted.
