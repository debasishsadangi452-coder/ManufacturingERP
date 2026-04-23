# Deploying to Vercel

To successfully deploy the **brewmaster-ui** to Vercel, follow these settings in the Vercel Dashboard:

### 1. Project Settings
- **Framework Preset**: Vite
- **Root Directory**: `brewmaster-ui` (Crucial if your repo has multiple folders)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`

### 2. Environment Variables
Ensure you add the following variable in the Vercel Dashboard:
- `VITE_API_URL`: Your backend API URL (e.g., `https://your-backend.up.railway.app`)

### 3. SPA Routing
I have added a `vercel.json` file to the root of the frontend directory. This handles the routing for the Single Page Application (SPA), preventing 404 errors when refreshing pages.

### 4. Lockfile Cleaned
I have removed `bun.lockb` and `yarn.lock` to ensure Vercel uses `npm` consistently, which I've verified works for the production build.
