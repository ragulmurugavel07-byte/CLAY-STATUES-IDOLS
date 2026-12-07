# Render + MongoDB Atlas setup

This project uses a Python Flask API and MongoDB (PyMongo). The frontend is built
with Vite and served by Flask from the same Render Docker service.

## Required Render environment variables

In Render, open the Web Service -> Environment and set:

- `MONGODB_URI`: the MongoDB Atlas connection string, for example
  `mongodb+srv://DB_USER:URL_ENCODED_PASSWORD@cluster-name.xxxxx.mongodb.net/clay_statues_idols?retryWrites=true&w=majority`
- `JWT_SECRET`: a long, random secret. Do not use the example/development value.

The application now deliberately stops during startup if either required
production variable is missing. It will no longer silently use
`mongodb://127.0.0.1:27017`, which is only suitable for local development.

## MongoDB Atlas checklist

1. In Atlas, create a database user with read/write access to the app database.
2. Copy the connection string from Connect -> Drivers.
3. Replace the username and password placeholders. URL-encode special
   characters in the password (for example `@`, `:`, `/`, `#`, `%`).
4. In Atlas Network Access, allow connections from your Render service's
   outbound IP range(s). For a quick connectivity test only, `0.0.0.0/0`
   allows connections from anywhere; use a strong unique database password
   and restrict the access list again when practical.
5. Paste the full URI into Render's `MONGODB_URI` environment variable.
6. Save changes and redeploy the service.

Do not commit `.env` files or share the URI/password publicly.

## Verify

After deployment, open:

`https://YOUR-RENDER-SERVICE.onrender.com/api/health`

Expected when Atlas is reachable:

`{"db":"connected","ok":true}`

If startup fails, inspect Render Runtime Logs. A missing variable now produces
a clear startup error. If the URI is present but Atlas cannot be reached,
check the database username/password, password URL encoding, cluster status,
and Atlas Network Access list.
