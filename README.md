# School Fee Management

## Local Development

The local `.env` uses SQLite at `prisma/dev.db` by default. Install dependencies and start the app:

```bash
npm install
npx prisma db push
npm run dev
```

Open `http://localhost:3000`. Uploaded photos and logos are stored in the local database.

For an isolated deployment containing test data only, you may set `TEST_AUTH_BYPASS=true` to skip login. This grants full administrator access to anyone who can reach the deployment. Never enable it on a deployment containing real or private data; remove the variable after testing. It defaults to disabled.

## Deploy to Vercel

The app uses Turso (hosted libSQL) for persistent data and assets on Vercel. Runtime uploads do not use the Vercel filesystem.

1. Create a Turso database and auth token using the [Turso CLI](https://docs.turso.tech/cli/introduction):

   ```bash
   turso db create school-fees
   turso db show school-fees --url
   turso db tokens create school-fees
   ```

2. Create the database tables from the project root:

   ```bash
   turso db shell school-fees < prisma/turso-schema.sql
   ```

3. Push this project to a Git provider and import it into Vercel. Keep the Next.js framework preset and `npm run build` build command.

4. Add these environment variables in Vercel Project Settings for Production (and Preview if desired):
   - `TURSO_DATABASE_URL`: the `libsql://...` URL from `turso db show`.
   - `TURSO_AUTH_TOKEN`: the token from `turso db tokens create`.
   - `DATABASE_URL`: set to the same `libsql://...` URL for Prisma client generation.
   - `JWT_SECRET`: a unique random secret of at least 32 characters.
   - `JWT_EXPIRES_IN`: `8h`.
   - `TEST_AUTH_BYPASS`: leave unset or set to `false` for a normal protected deployment. Set to `true` only for an isolated test deployment with no real/private data; this grants public administrator access.
   - `APP_URL`: the deployed site URL, for example `https://your-project.vercel.app`.
   - `SEED_ADMIN_EMAIL`: the initial administrator's email.
   - `SEED_ADMIN_PASSWORD`: a unique password of at least 12 characters.
   - Optional profile variables: `SEED_ADMIN_NAME`, `SCHOOL_NAME`, `SCHOOL_ADDRESS`, `SCHOOL_PHONE`, and `SCHOOL_EMAIL`.

5. Deploy, then create the initial administrator once from a trusted local terminal. Set the same Turso URL, token, admin email, and admin password in that terminal environment, then run:

   ```bash
   npm run seed:admin
   ```

   This creates only the administrator and school profile, not sample accounts or demo school data. Do not run `prisma/seed.ts` against production; it creates demo users, students, invoices, and payments.

Local `prisma/dev.db` data is not copied to Turso. Back up and migrate any data you need before switching users to the deployed app. Keep Turso tokens and `JWT_SECRET` private; never commit them or put them in `NEXT_PUBLIC_*` variables.

## Build

```bash
npm run build
```
