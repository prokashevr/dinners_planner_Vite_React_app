#!/usr/bin/env node
// Bulk-imports a recipes.json file (shape: [{id,name,author,proteins,complexity,daysCovered}, ...])
// into the Supabase `recipes` table for a specific user.
//
// Usage:
//   1. Copy .env.import.example to .env.import and fill SUPABASE_URL,
//      SUPABASE_SERVICE_ROLE_KEY, USER_ID.
//   2. node scripts/import-recipes-to-supabase.js path/to/recipes.json
//
// The service role key bypasses RLS — keep it local. .env.import is
// in .gitignore by default. Never check it in.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

loadEnv({ path: '.env.import' });

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, USER_ID } = process.env;
const file = process.argv[2];

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !USER_ID) {
    console.error('Missing env vars. Populate .env.import with SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, USER_ID.');
    process.exit(1);
}
if (!file) {
    console.error('Usage: node scripts/import-recipes-to-supabase.js <path/to/recipes.json>');
    process.exit(1);
}

function toDbRecipe(recipe, userId) {
    return {
        user_id: userId,
        name: recipe.name,
        author: recipe.author,
        proteins: recipe.proteins || [],
        complexity: recipe.complexity,
        days_covered: recipe.daysCovered,
        ingredients: recipe.ingredients || '',
        instructions: recipe.instructions || '',
        source_url: recipe.sourceUrl || '',
    };
}

const raw = readFileSync(resolve(file), 'utf8');
const recipes = JSON.parse(raw);
if (!Array.isArray(recipes)) {
    console.error('Expected an array of recipes in', file);
    process.exit(1);
}

const rows = recipes.map((r) => toDbRecipe(r, USER_ID));
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
});

const BATCH = 100;
let inserted = 0;

for (let i = 0; i < rows.length; i += BATCH) {
    const slice = rows.slice(i, i + BATCH);
    const { error } = await supabase.from('recipes').insert(slice);
    if (error) {
        console.error(`Batch ${i / BATCH + 1} failed:`, error.message);
        process.exit(1);
    }
    inserted += slice.length;
    console.log(`Inserted ${inserted}/${rows.length}`);
}

console.log(`Done. ${inserted} recipes inserted for user ${USER_ID}.`);
