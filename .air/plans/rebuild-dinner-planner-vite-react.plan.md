# Rebuild Dinner Planner — Vite + React + Supabase + Vercel PWA

## Context

The user maintains a dinner planner at https://github.com/prokashevr/dinners_planner (vanilla-JS PWA, GitHub Pages, recipes baked into a static `docs/recipes.json`). They want a proper hosted version that:

- loads recipes from a real database, so the recipe book grows through the UI (not via code edits)
- supports auth, so the recipe book is per-user
- deploys to Vercel
- still feels like the old app — warm beige + burnt orange, mobile-first, installable

**Hard constraint:** the old repo at `github.com/prokashevr/dinners_planner` must remain untouched. The old GitHub Pages app keeps working at its current URL. The old repo is **reference only** — no commits, no PRs, no copying files in place.

The current working directory `/Users/roman.prokashev/air/dinners_planner_Vite_React_app/` is empty except for `.git`. We scaffold here. The user is responsible for creating the corresponding GitHub remote (e.g. `dinners_planner_app` or `dinners-planner-v2`) and pointing this repo at it later.

Findings from exploring the old app:
- Planner algorithm in `docs/app.js` is a backtracking subset selector: filter recipes by protein/complexity → split into Katya/Roma pools by author → enumerate possible Katya-day totals → solve `pickSubset()` for both cooks → return first valid solution shuffled.
- Recipe shape: `{ id, name, author ('Katya'|'Roma'), proteins: [], complexity: 'simple'|'medium'|'complex', daysCovered: 1|2 }`. 53 recipes, mixed Russian text. Note: only `complexity === 'complex'` is filtered when `allowComplex` is false — `medium` always passes.
- State key: `dinnerPlanner_v2`. New app bumps to `dinnerPlanner_v3`.
- Plan shape: `{ days: [{ dayIndex, recipe, spanStart, spanLength, custom }], generatedAt }`.
- Visual palette (CSS vars from `docs/styles.css`): bg `#fdf8f1`, ink `#2a1f17`, accent `#c2410c`, sage `#6b7f55`, surfaces `#f6ede0`/`#ede1cd`, radius 14px, shadows `0 6px 18px rgba(74,42,15,.08)`, max-width 720px, Inter font.
- Old app already PWA-ready: manifest, icons (192/512/maskable/apple), service worker.

## Goal

Scaffold a new Vite + React + Supabase + Vercel PWA in this empty repo that ports the dinner-planner behavior, loads recipes from Supabase, lets users add recipes through the UI, gates everything behind Supabase Auth, and persists planner setup/plan in localStorage.

## Approach

Three logical milestones, all in this single repo and plan. Each milestone is a working increment.

1. **Foundation + planner** — Vite/React scaffold, port the planner algorithm, build the setup/plan UI. Works locally without any backend (sample recipes hardcoded in App for testing).
2. **Supabase + auth + recipe CRUD** — DB schema, auth gate, recipe loading, recipe creation form. App now requires login and pulls recipes from the DB.
3. **PWA + import + deploy** — `vite-plugin-pwa`, manifest + icons, seed-import script for the 53 old recipes, Vercel-ready config.

Key decisions:
- **Port, don't copy.** Old planner uses a global `recipes` array. New `generatePlan(recipes, setup)` is pure — recipes injected, not global. No file content is copied from the old repo; logic is reimplemented.
- **localStorage for planner state, Supabase for recipes.** Saved meal plans deferred per brief. Only recipes go to DB in milestone 1.
- **Auth-required from day one.** Even though the brief calls auth "optional in milestone 1", the RLS policies require `user_id` and Phase 6/8 of the brief gate the UI on auth. Cleaner to enforce from the start than to rip in later. Temporary public-read RLS policy is for the dev environment only.
- **Two levels of view state**: App-level `'planner' | 'recipes'` (top tabs after login); within planner, `'setup' | 'plan'` (lives in `usePlannerState`).
- **Out of scope for this milestone** (per brief): saved meal plans in DB, image upload, real offline sync.

## File Changes

All files are **Create** (the directory is empty).

**Project root**
- `package.json` — Vite React scaffold + `@supabase/supabase-js` + `vite-plugin-pwa`
- `vite.config.js` — React plugin + PWA plugin (manifest, workbox `generateSW` strategy)
- `index.html` — root, with viewport-fit=cover and theme-color meta
- `.gitignore` — adds `node_modules`, `dist`, `.env`, `.env.import`
- `.env.example` — `VITE_SUPABASE_URL=`, `VITE_SUPABASE_ANON_KEY=`
- `.env.import.example` — `SUPABASE_URL=`, `SUPABASE_SERVICE_ROLE_KEY=`, `USER_ID=`
- `README.md` — local dev, schema setup, env vars, seed import, Vercel deploy

**src/**
- `main.jsx` — ReactDOM root
- `App.jsx` — `useAuth` gate; if no user → `AuthView`; else top tabs `'planner' | 'recipes'`; passes `recipes` from `useRecipes` into the planner
- `styles.css` — recreates the old palette via CSS variables; pills/cards/steppers/toggles styled to match old visual feel; mobile-first 720px max-width

**src/lib/**
- `supabase.js` — exports `supabase` client or `null` if env vars missing (per brief)
- `planner.js` — exports:
  - `PROTEIN_LABELS` (12-key map per brief)
  - `proteinLabel(protein)` — fallback to titlecase if unknown key
  - `uniqueProteins(recipes)` — labeled keys first, unknowns appended
  - `recipeMatches(recipe, setup)` — protein-overlap rule (empty proteins → all match) + complex filter
  - `generatePlan(recipes, setup)` — backtracking solver: filter → split by author → enumerate Katya day totals → `pickSubset` per cook with `MAX_RECIPE_DAYS = 2` → return `{ days, generatedAt }` or `null`
- `recipeMapper.js` — `fromDbRecipe(row)` and `toDbRecipe(recipe, userId)` per brief

**src/hooks/**
- `useAuth.js` — `getSession` + `onAuthStateChange` listener, `{ user, loading }` per brief
- `useRecipes.js` — load on mount when user is set; `addRecipe`, `updateRecipe`, `deleteRecipe`; uses `fromDbRecipe`/`toDbRecipe`; sorts by name
- `usePlannerState.js` — localStorage key `dinnerPlanner_v3`; default state per brief (`view`, `setup{ totalDays, cookingEvenings, proteins, allowComplex, katyaEvenings, romaEvenings }`, `plan`, `savedAt`)

**src/components/**
- `AuthView.jsx` — magic-link first; email/password fallback if user toggles
- `SetupView.jsx` — steppers (totalDays 1–14, cookingEvenings 1–14), Katya/Roma split with auto-balance, `ProteinPills`, `allowComplex` toggle, validation, "Generate plan" button
- `PlanView.jsx` — summary line, ordered day list, "Regenerate" / "New plan" / "Edit setup" buttons; "Save" stays local for now (writes `savedAt`)
- `DayCard.jsx` — recipe name, tags (author colored Katya orange / Roma sage, veg, complexity), 2-day span indicator, edit panel: alternatives sample + custom meal input + remove day
- `ProteinPills.jsx` — reusable, takes `selected`, `available`, `onToggle`
- `RecipeList.jsx` — list of user recipes, "Add recipe" button, edit/delete affordances
- `RecipeForm.jsx` — name, author, proteins (pills), complexity (radio), daysCovered (1/2 stepper), ingredients, instructions, sourceUrl

**public/**
- `manifest.webmanifest` — name, short_name, theme_color `#fdf8f1`, display `standalone`
- `icons/icon-192.png`, `icon-512.png`, `icon-maskable.png`, `apple-touch-icon.png` — placeholders; user can replace with real icons from old repo if desired

**supabase/**
- `schema.sql` — `recipes` table per brief + 4 user-scoped RLS policies + the temp public-read policy clearly commented as dev-only

**scripts/**
- `import-recipes-to-supabase.js` — Node script: reads `.env.import`, takes path to a `recipes.json` argv, maps via `toDbRecipe` (with `USER_ID` from env), bulk-inserts using service role key

## Implementation Steps

**Milestone 1 — Scaffold + planner (no backend)**

1. `npm create vite@latest . -- --template react` (use `.` since cwd is empty + git-initialized; if scaffolder refuses, scaffold to a sibling and move files in)
2. `npm install` then `npm install @supabase/supabase-js vite-plugin-pwa`
3. Add `.env*` to `.gitignore`; create `.env.example` and `.env.import.example`
4. Replace `src/App.jsx`, `src/main.jsx`; create `src/styles.css` recreating the old palette and component look
5. Create `src/lib/planner.js` — port the algorithm from old `docs/app.js` as a pure function `generatePlan(recipes, setup)`. Keep variable names close to old app (`MAX_RECIPE_DAYS`, `pickSubset`, etc.) for review-by-comparison.
6. Create `src/components/SetupView.jsx`, `PlanView.jsx`, `DayCard.jsx`, `ProteinPills.jsx`. Wire `App.jsx` with a hardcoded sample of 6–8 recipes inline so the planner can be exercised without a backend.
7. Create `src/hooks/usePlannerState.js` (key `dinnerPlanner_v3`)
8. Verify: `npm run dev` boots, setup → generate → plan renders, refresh keeps state.

**Milestone 2 — Supabase + auth + recipe CRUD**

9. Write `supabase/schema.sql` per brief (table + 4 RLS policies + dev-only public-read policy in a clearly labeled section)
10. README: document running this in Supabase SQL editor (user does this manually in their Supabase project)
11. Create `src/lib/supabase.js`
12. Create `src/lib/recipeMapper.js`
13. Create `src/hooks/useAuth.js`
14. Create `src/components/AuthView.jsx` (magic link)
15. Create `src/hooks/useRecipes.js` — `loadRecipes`, `addRecipe`, `updateRecipe`, `deleteRecipe`
16. Create `src/components/RecipeList.jsx` and `RecipeForm.jsx`
17. Update `App.jsx`: gate on `useAuth`, top tabs `planner|recipes`, swap the hardcoded sample for `useRecipes()` data into `generatePlan`
18. Verify: log in via magic link, add a recipe, generate a plan that includes it.

**Milestone 3 — PWA + import + deploy**

19. Configure `vite-plugin-pwa` in `vite.config.js` (manifest entries, `registerType: 'autoUpdate'`, workbox glob for built assets)
20. Add `public/manifest.webmanifest` and placeholder icons in `public/icons/`
21. Write `scripts/import-recipes-to-supabase.js`. Loads `dotenv` from `.env.import`. CLI: `node scripts/import-recipes-to-supabase.js <path/to/recipes.json>`. Maps each row through `toDbRecipe(recipe, USER_ID)` and bulk-inserts.
22. README: how to download the old `recipes.json` once and run the import.
23. Verify `npm run build` succeeds and `dist/` contains `sw.js` + `manifest.webmanifest`.
24. README: Vercel project setup — framework Vite, build `npm run build`, output `dist`, env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. User does this manually.

## Acceptance Criteria

1. `npm install && npm run dev` starts the dev server with no errors.
2. `npm run build` produces a `dist/` directory; `npx serve dist` serves a working SPA.
3. Running `supabase/schema.sql` against a fresh Supabase project creates the `recipes` table with RLS enabled and the 4 user-scoped policies.
4. With env vars unset, the app boots and shows a clear "missing Supabase config" notice (does not crash).
5. With env vars set and no session, the app shows `AuthView`.
6. After magic-link login, the app shows the planner screen and `useRecipes` loads rows for the current user.
7. Submitting `RecipeForm` inserts a row in `recipes` and the new recipe appears in `RecipeList` immediately, without a page reload.
8. The just-added recipe is selectable when generating a plan.
9. Planner output matches old-app behavior on these test cases:
   - 7 days, 4 evenings, 2/2 split, no proteins, `allowComplex=false` → returns 7 days filled with simple/medium recipes spanning the right total days.
   - 7 days, 4 evenings, only `chicken` selected → every returned recipe has `chicken` in its `proteins`.
   - `allowComplex=false` → no `complexity: 'complex'` recipe appears (medium recipes still allowed).
   - Recipe with `daysCovered: 2` → fills two consecutive days with the same recipe (`spanLength: 2`).
10. Custom meal: typing a name in the day-card edit panel produces a day with `custom: true` and `daysCovered: 1`.
11. Planner setup + plan survive reload via localStorage `dinnerPlanner_v3`.
12. `manifest.webmanifest` is reachable from the served app; Lighthouse "Installable" check passes.
13. `.env`, `.env.import`, `node_modules`, `dist` are all in `.gitignore`. No real Supabase keys are committed.
14. Old repo `github.com/prokashevr/dinners_planner` has no commits, branches, or PRs created during this work.

## Verification Steps

After each milestone:

- **Milestone 1**: `npm run dev`. With 6–8 hardcoded recipes in App, walk through setup → generate → confirm day cards render with author/protein/complexity tags. Refresh and confirm setup persists.
- **Milestone 2**: Create a Supabase project, run `schema.sql`, set `.env`, sign in via magic link, add 3 recipes via the form, verify they appear in the list and are usable in the planner. Sign out, refresh — `AuthView` shown.
- **Milestone 3**:
  - `npm run build && npx serve dist` — confirm the service worker registers in DevTools → Application.
  - Lighthouse PWA audit on the served `dist/` — installable + offline-capable shell.
  - Run `node scripts/import-recipes-to-supabase.js path/to/recipes.json` against a test Supabase project with service role key in `.env.import` — confirm 53 records inserted.

End-to-end happy path:
1. Open the deployed Vercel URL on phone, install via "Add to Home Screen".
2. Sign in with magic link.
3. Add a recipe via the Recipes tab.
4. Switch to Planner, generate a 7-day plan that includes the new recipe.
5. Open a day card, swap to an alternative.
6. Reload — plan persists; recipes still load from Supabase.

## Risks & Mitigations

1. **Planner algorithm divergence from the old app.** The backtracking solver has subtle ordering and randomization. *Mitigation*: keep the function structure and constants (`MAX_RECIPE_DAYS`, `ALT_SAMPLE_SIZE`) parallel to the old app for easy side-by-side review. Hand-validate the four test cases in acceptance criterion #9 with the old app open in a browser tab.
2. **RLS misconfiguration locks users out of their own recipes.** `auth.uid()` must equal `user_id` on insert. *Mitigation*: `toDbRecipe(recipe, userId)` always sets `user_id`; copy the policy SQL exactly from the brief; the dev-only public-read policy is clearly labeled and easy to drop.
3. **Service role key leaking into git.** Catastrophic if pushed. *Mitigation*: `.env.import` in `.gitignore` from step 1; only `.env.import.example` is committed; README has an explicit warning section.
4. **vite-plugin-pwa version mismatch with current Vite/React.** Sometimes breaks on major bumps. *Mitigation*: pin to a known-good version. If it breaks during milestone 3, fall back to a hand-written `public/sw.js` + static `manifest.webmanifest` and skip the plugin.
5. **`npm create vite@latest .` may refuse a non-empty cwd** because of the `.git` directory. *Mitigation*: if it refuses, scaffold into a sibling temp directory, move files in, delete the temp dir.
6. **GitHub repo doesn't exist yet, `gh` CLI not installed.** *Mitigation*: README documents the manual step — user creates the repo on github.com via web UI, then `git remote add origin …` locally. No automation needed in the plan.