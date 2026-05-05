# Dinner Planner — Vite + React + Supabase + PWA

Replacement for the static `dinners_planner` GitHub Pages app. Recipes live in a Supabase database, the app runs as an installable PWA, and deploys to Vercel.

## Stack

- Vite + React 18
- Supabase (Postgres + Auth + RLS)
- vite-plugin-pwa (Workbox)

## Local development

```sh
npm install
cp .env.example .env   # then fill in your Supabase URL + anon key
npm run dev
```

If the `.env` is missing or empty the app boots and shows a "Missing Supabase config" notice instead of crashing.

## Supabase setup

1. Create a Supabase project.
2. In the SQL editor, paste and run `supabase/schema.sql`. This creates the `recipes` table, enables RLS, and installs four user-scoped policies.
3. **Auth → URL Configuration**: add your local dev origin (e.g. `http://localhost:5173`) and any deployed origins to "Site URL" and "Redirect URLs" so magic-link emails come back to the app.
4. Copy the project URL and anon key into `.env`:

```
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

## Importing the old recipes

The old vanilla-JS app keeps its recipes in `docs/recipes.json`. To seed your Supabase project with that list:

1. Sign in once via the app so your Supabase user exists.
2. Get your `user_id` from the Supabase dashboard (Authentication → Users → row UUID).
3. Get the **service role key** (Project settings → API → service_role). Treat it like a password.
4. `cp .env.import.example .env.import` and fill in:

```
SUPABASE_URL=https://xxxxxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
USER_ID=<your auth user uuid>
```

5. Download a copy of the old `recipes.json` (e.g. from your local clone of `prokashevr/dinners_planner` at `docs/recipes.json`), then:

```sh
node scripts/import-recipes-to-supabase.js path/to/recipes.json
```

`.env.import` is in `.gitignore`. **Never commit it** — the service role key bypasses RLS and can read/write any row in the project.

## Build

```sh
npm run build
npx serve dist
```

`dist/` will contain `sw.js` and `manifest.webmanifest`. Run a Lighthouse PWA audit on the served `dist/` to confirm the "Installable" check passes.

## Deploy on Vercel

1. Push this repo to GitHub.
2. New Vercel project → import the repo.
3. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
4. Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
5. Deploy. Add the production URL to Supabase **Auth → URL Configuration** so magic-link emails come back to the right origin.

## Layout

```
src/
  App.jsx                  auth gate + tab switcher
  main.jsx                 React root
  styles.css               warm beige + burnt orange palette ported from old app
  lib/
    planner.js             pure planner algorithm (port of old docs/app.js)
    recipeMapper.js        DB row ↔ UI recipe shape
    supabase.js            Supabase client (or null if env vars missing)
  hooks/
    useAuth.js             session + auth state listener
    useRecipes.js          load / add / update / delete recipes
    usePlannerState.js     localStorage-backed setup + plan state (key dinnerPlanner_v3)
  components/
    AuthView.jsx           magic-link, with email/password fallback
    SetupView.jsx          steppers, protein pills, cook split
    PlanView.jsx           day list, regenerate, save (local), edit
    DayCard.jsx            single day card with inline alt picker
    ProteinPills.jsx       reusable selectable pill list
    Stepper.jsx            +/- numeric stepper
    RecipeList.jsx         recipe library tab
    RecipeForm.jsx         add/edit form
supabase/
  schema.sql               table + RLS policies
scripts/
  import-recipes-to-supabase.js   bulk seed via service role key
public/
  manifest.webmanifest     PWA manifest
  icons/                   192/512/maskable/apple icons
```

## Notes

- Saved meal plans are kept locally for now (localStorage key `dinnerPlanner_v3`). Persisting plans to the DB is a follow-up.
- The old app at `prokashevr/dinners_planner` is reference only — it stays live at its current GitHub Pages URL.
