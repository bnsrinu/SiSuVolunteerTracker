# SiSu web portal (GitHub Pages)

A small static website, separate from the app, that needs no sign-in:

| Page | What it does |
|---|---|
| `index.html` | Home page with links, and the maintenance notice when one is set |
| `certificate.html` | Confirms a certificate number (`?no=SISU-XXXX-XXXX` checks straight away) |
| `checkin.html` | Shows which event a QR code or event code belongs to (`?code=...`), with a camera scanner where the browser has one |
| `delete-account.html` | Account deletion request. Give this link to Google Play (Data safety → account deletion) |
| `privacy.html` | Terms of Service & Privacy Policy, the same text as in the app. Give this link to Google Play and the App Store |
| `app/` | The website version of the app (sign-in needed). Built from the app's code with `flutter build web --csp --base-href /SiSuVolunteerTracker/app/` (`--csp`: needed by the Content-Security-Policy in `app/web/index.html`) and copied here; it is not kept in the source repository's `portal/` folder |

It is plain HTML, CSS and JavaScript: no build step, no cookies, no tracking, no third-party code
(Google reCAPTCHA is loaded only on the deletion form, and only when it has been switched on in the app's configuration).

## Deploy to GitHub Pages

**Option A: from this repository (automatic)**

1. Edit `portal/config.js` and set `apiUrl` to the address of your SiSu server.
2. On GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Push to `main`. The workflow `.github/workflows/portal-pages.yml` publishes the `portal/` folder.
   You can also run it by hand: **Actions → Portal (GitHub Pages) → Run workflow**.
4. The address appears under **Settings → Pages**, e.g. `https://<user>.github.io/<repository>/`.
   GitHub Pages needs a public repository on the free plan. If this repository is private, use option B.

**Option B: its own public repository (keeps the app code private)**

1. Create a new public repository, e.g. `sisu-portal`.
2. Copy everything inside `portal/` (including `.nojekyll`) into the root of that repository and push.
3. **Settings → Pages → Source: Deploy from a branch → `main` / `(root)` → Save.**
4. The portal is at `https://<user>.github.io/sisu-portal/` after a minute or two.

**Then, for both options**

5. In the app's configuration: **Menu → Configuration → Portal, support and maintenance → Web portal address**,
   and save the portal address.
6. Open the portal and try: a certificate number, the event code `O1WD-2026` (test data), and the deletion form.
7. Play Console → App content → Data safety: use `…/delete-account.html` as the account deletion link and
   `…/privacy.html` as the privacy policy link.

A custom domain works too: **Settings → Pages → Custom domain**, then add the DNS record GitHub shows.

## reCAPTCHA on the portal

Create a **reCAPTCHA v3** key at <https://www.google.com/recaptcha/admin> and add your portal's domain
(e.g. `<user>.github.io`). In the app: **Configuration → Google reCAPTCHA → Site key: web portal**, plus the secret key.
The portal reads the site key from the server, so nothing here needs editing.

## Updating the policy text

The policy is edited in the app (Configuration → Terms & Privacy) and `privacy.html` shows that text. The built-in text, used when nothing is saved, lives in `app/assets/about/terms.md`; after changing it run `portal/sync-terms.sh` and commit `portal/terms.md`.

## What the server allows from the portal

The portal has no app secret (a web page can't keep one). The server accepts only these actions from it, only the
listed fields, and counts them against the strict sign-in rate limit per network:

| Action | Fields | Returns |
|---|---|---|
| `publicCertificate` | `certificateNo` | What is printed on the certificate. Never the email address |
| `publicEvent` | `code` | Event name, organization, dates, place. No personal data |
| `deletionRequest` | `email`, `accountKey` or `eventCode`, `reason` | The same answer whether or not an account matched |
| `publicConfig` | none | reCAPTCHA site keys and mode, portal address, maintenance notice |

## Try it locally

```
cd portal && python3 -m http.server 8000
```

Open <http://localhost:8000>. Point `config.js` at a local API (`backend/postgres/api/server.js`) to test without the cloud server.
