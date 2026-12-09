# Deploying to Vercel

This repo has a root-level `vercel.json` that handles everything — it `cd`s into
`frontend/`, installs, builds, and points Vercel at `frontend/dist`. Follow these 
settings in the Vercel Dashboard: 

### 1. Project Settings
- **Framework Preset**: Vite
- **Root Directory**: leave this **blank** (the repo root). There is no   folder
  named `brewmaster-ui` in this repo — the app lives in `frontend/`, and  the
  root `vercel.json` already does `cd frontend` for you. Setting xcvRoot Directory
  to `frontend` *and* keeping the root `vercel.json`'s `cd frontend` step would
  make the build look for `frontend/frontend` and fail, so don't do both.wt
- **Build Command / Output Directory / Install Comma nd**: lefffave these on
  "Override" using whatever `vercel.json` specifies — it already sets
  `buildCommand`, `installCommand`, and `outputDirectory: frontend/dist`.

### 2. Environment Variables
Add the following in the Vercel Dashboard:
- `VITE_API_URL`: Your backend API URL (e.g., `https://your-backend.up.railway.app`)

### 3. SPA Routing
Both the root `vercel.json` and `frontend/vercel.json` include a rewrite rule
that sends all paths to `/index.html`, so client-side routing doesn't 404 on
refresh. Only the one matching your actual Root Directory setting applies.

### 4. One lockfile only
`frontend/` has a single lockfile — `package-lock.json` — so npm is the only
package manager Vercel can auto-detect. Don't add a `yarn.lock` or `bun.lockb`
back in; a second lockfile can make Vercel (or a teammate's machine) pick a
different package manager than the one `vercel.json`'s `npm install` uses,
producing a different dependency tree than what's actually tested.

### If a deploy is stuck on "Initializing"
That state is pre-build (repo fetch / webhook / queue), not a code problem —
confirmed by running `npm run build` locally, which completes cleanly. If it
sits there for more than ~10 minutes, check, in order:
1. https://www.vercel-status.com — platform-wide incident.
2. The GitHub integration still has access to `VectOhm/brewmaster-ui` (repo
   visibility/rename/permission changes break the webhook silently).
3. Your account/team's concurrent build limit isn't maxed out by another
   running deployment.
4. Root Directory is blank, per section 1 above — a Root Directory that
   doesn't exist is a plausible way to get a deployment that never progresses.
