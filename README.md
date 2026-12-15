# SiliconTime — engineering timesheets for pre- and post-silicon teams

Engineers log weekly hours split by **chip/project**, **phase** (pre-silicon, post-silicon, general) and
**activity** (RTL, verification, DFT, physical design, bring-up, validation, characterization, ATE…).
Leads review weeks, manage the chip portfolio and see effort analytics.

| Part | Stack | Folder |
| --- | --- | --- |
| Web app | React (CRA + craco), Tailwind, Recharts | `frontend/` |
| API | FastAPI, MongoDB (motor) | `backend/` |

## Deploy (shareable site)

1. **Database — MongoDB Atlas** (free M0): create a cluster and a database user, allow network access from
   `0.0.0.0/0`, and copy the `mongodb+srv://…` connection string.
2. **API — Render**: *New → Blueprint* → this repo. `render.yaml` creates the `silicontime-api` service.
   Fill in `MONGO_URL`, `ADMIN_EMAIL`, a strong `ADMIN_PASSWORD`, and `FRONTEND_URL` (the Vercel site).
3. **Web app — Vercel**: `vercel.json` builds `frontend/` and forwards `/api/*` to the Render service, so the site
   and API share one address. If Render gives the service a different URL, update the `/api` rewrite.
   To let people open the site without a Vercel login, turn off *Settings → Deployment Protection → Vercel
   Authentication*.

Free Render services sleep after ~15 minutes idle; the first request afterwards takes 30–60 seconds and the
scheduled reminder emails only run while the service is awake.

## Run locally

Backend (needs `MONGO_URL` and `DB_NAME`, e.g. in `backend/.env`):

```powershell
cd backend
pip install -r requirements.deploy.txt
uvicorn server:app --port 8001
```

Frontend:

```powershell
cd frontend
npm ci
$env:REACT_APP_BACKEND_URL = "http://localhost:8001"; npm start
```

Tests (backend running): `REACT_APP_BACKEND_URL=http://localhost:8001 pytest backend/tests`.

## History

An earlier single-laptop Node.js edition (`server.js`, `public/`, SQLite/Postgres) was merged in PR #2 and
replaced by this app in PR #3; it remains available in the git history.
