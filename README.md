# CLAY-STATUES-IDOLS

## Deploying to Render

This repository's API is **Python Flask**, not Node.js/Express. The React/Vite
frontend is built into `dist/`, and Flask serves that build together with `/api/*`.

The included `Dockerfile` builds the frontend with Node and runs the Flask API
with Python. `render.yaml` configures a Docker-based Render Web Service.

1. Push this repository to GitHub.
2. In Render, create a new Blueprint (or Docker Web Service) from the repository.
3. Set `MONGODB_URI` to the MongoDB Atlas connection string. Set Atlas Network
   Access to allow connections from Render (use Render's outbound IP guidance
   where available; avoid unrestricted access as a permanent setting).
4. Set `JWT_SECRET` to a long, random secret if you are not using the generated
   value from `render.yaml`.
5. Deploy. The container starts `python backend/main.py --api-only` and binds
   to Render's `PORT` environment variable.

Do not use `npm run start` as the Render start command: that command starts the
Vite development server and its `/api` proxy points to `127.0.0.1:5000`. The
production container does not use the Vite development proxy.

Optional email/SMS settings are documented in `.env.example`. Do not commit
real `.env` files or secrets.
