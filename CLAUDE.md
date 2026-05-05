# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```sh
npm run dev              # Vite dev server (http://localhost:5173)
npm run build            # production build into dist/ (includes sw.js + manifest.webmanifest)
npm run preview          # serve the built dist/
npm run import-recipes -- path/to/recipes.json   # bulk seed Supabase via service role
```

There is no test runner and no linter configured. PWA assets (service worker, manifest) are only emitted by `vite build`, not `vite dev` — verify install/offline behavior against `dist/` (e.g. `npx serve dist`).

## Environment

- `.env` — required for app runtime: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. If missing, `App.jsx` short-circuits to a "Missing Supabase config" banner instead of crashing (see `supabaseConfigured` in `src/lib/supabase.js`).
- `.env.import` — required only for the bulk import script: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `USER_ID`. The service role key bypasses RLS — gitignored, never commit.

## Architecture

### Two-gate startup

`src/App.jsx` is the only routing layer:
1. If Supabase env vars are missing → config banner.
2. Else `useAuth` waits for session → if no user → `AuthView` (magic-link, password fallback).
3. Else a tab switcher between `PlanView`/`SetupView` (Planner tab) and `RecipeList` (Recipes tab).

There's no React Router; navigation is local state.

### State lives in two places, deliberately

- **Recipes** → Supabase, fetched per-user by `useRecipes` (`src/hooks/useRecipes.js`). Every CRUD call goes through `recipeMapper.js`, the single boundary that translates camelCase app shape ↔ snake_case DB rows. Don't bypass it: if you add a recipe field, update both `fromDbRecipe` and `toDbRecipe` plus the `supabase/schema.sql` column.
- **Planner setup + current plan** → `localStorage` under key `dinnerPlanner_v3`, owned by `usePlannerState` (`src/hooks/usePlannerState.js`). Plans are intentionally not persisted to Supabase yet; "Save" just stamps `savedAt` in localStorage. Any setup/plan mutation goes through this hook so the persistence side-effect stays in one place.

### Planner algorithm (`src/lib/planner.js`)

`generatePlan(recipes, setup)` is a constrained backtracking search:

- Splits the filtered recipe pool by `author` (`'Katya'` | `'Roma'` — these are the only two allowed by the DB check constraint).
- `setup.cookingEvenings` is the **count** of recipes to cook; `katyaEvenings + romaEvenings` should equal it.
- `setup.totalDays` is the number of dinner slots to fill. Each recipe has `daysCovered ∈ {1, 2}` (leftovers cover day 2). The search must cover all days exactly using the chosen recipe count per author.
- `pickSubset` does randomized DFS to find K recipes from one author summing to a target day count. Must enumerate `kDayTargets` because once you fix Katya's day total, Roma's is determined.
- Returns `null` when the pool can't satisfy the constraints — UI surfaces this as "couldn't generate" rather than throwing.

`recipeMatches` filters by selected proteins (empty = any) and drops `complexity === 'complex'` unless `setup.allowComplex`.

`sampleAlternatives` powers the inline day-replace picker in `DayCard` — only returns recipes whose `daysCovered ≤ remainingSpan` so a 2-day recipe can't be slotted into a 1-day tail.

### Database schema constraints worth knowing

`supabase/schema.sql` enforces:
- `author IN ('Katya', 'Roma')` — the planner pool split depends on these exact strings.
- `complexity IN ('simple', 'medium', 'complex')`.
- `days_covered BETWEEN 1 AND 2`.
- Per-user RLS via `auth.uid() = user_id` on all four CRUD policies.

There is a commented-out `recipes_dev_public_read` policy at the bottom of the schema. It must stay commented (or be dropped) before sharing the deployment with other users.

### PWA

`vite-plugin-pwa` with `registerType: 'autoUpdate'` and `navigateFallback: '/index.html'` (SPA shell). Manifest is defined inline in `vite.config.js`, not in `public/`. The `public/manifest.webmanifest` and icons under `public/icons/` are referenced via `includeAssets`.
