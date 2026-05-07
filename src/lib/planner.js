export const MAX_DAYS = 14;
export const MIN_DAYS = 1;
export const MAX_RECIPE_DAYS = 2;
export const ALT_SAMPLE_SIZE = 6;

export const PROTEIN_LABELS = {
    chicken: 'Chicken',
    beef: 'Beef',
    salmon: 'Salmon',
    tuna: 'Tuna',
    shrimps: 'Shrimp',
    codfish: 'Cod',
    herring: 'Herring',
    turkey: 'Turkey',
    halloumi: 'Halloumi',
    pork: 'Pork',
    'pork sausages': 'Sausage',
    mixed: 'Mixed',
    vegetarian: 'Veg',
};

export function proteinLabel(p) {
    return PROTEIN_LABELS[p] || String(p).replace(/\b\w/g, c => c.toUpperCase());
}

export function uniqueProteins(recipes) {
    const seen = new Set();
    recipes.forEach(r => (r.proteins || []).forEach(p => seen.add(p)));
    const order = Object.keys(PROTEIN_LABELS).filter(p => seen.has(p));
    seen.forEach(p => { if (!order.includes(p)) order.push(p); });
    return order;
}

export function recipeMatches(recipe, setup) {
    if (recipe.complexity === 'complex' && !setup.allowComplex) return false;
    if (!setup.proteins || setup.proteins.length === 0) return true;
    return (recipe.proteins || []).some(p => setup.proteins.includes(p));
}

function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function pickSubset(pool, count, targetDays) {
    if (count === 0) return targetDays === 0 ? [] : null;
    const shuffled = shuffle(pool);

    function recurse(idx, picked, sumDays) {
        if (picked.length === count && sumDays === targetDays) return picked;
        if (picked.length === count) return null;
        if (sumDays > targetDays) return null;
        if (idx >= shuffled.length) return null;
        const remainingCount = count - picked.length;
        const remainingDays = targetDays - sumDays;
        if (remainingDays < remainingCount) return null;

        const r = shuffled[idx];
        const tryInclude = recurse(
            idx + 1,
            [...picked, r],
            sumDays + r.daysCovered,
        );
        if (tryInclude) return tryInclude;
        return recurse(idx + 1, picked, sumDays);
    }

    return recurse(0, [], 0);
}

export function generatePlan(recipes, setup) {
    const filtered = recipes.filter(r => recipeMatches(r, setup));
    const katyaPool = filtered.filter(r => r.author === 'Katya');
    const romaPool = filtered.filter(r => r.author === 'Roma');

    const K = setup.katyaEvenings;
    const R = setup.romaEvenings;
    const T = setup.totalDays;

    if (K > katyaPool.length || R > romaPool.length) return null;

    const kDayTargets = [];
    for (let kd = K; kd <= K * MAX_RECIPE_DAYS; kd++) {
        const rd = T - kd;
        if (rd < R) continue;
        if (rd > R * MAX_RECIPE_DAYS) continue;
        kDayTargets.push(kd);
    }

    for (const kd of shuffle(kDayTargets)) {
        const rd = T - kd;
        const katyaPicks = pickSubset(katyaPool, K, kd);
        if (!katyaPicks) continue;
        const romaPicks = pickSubset(romaPool, R, rd);
        if (!romaPicks) continue;

        const allPicks = shuffle([...katyaPicks, ...romaPicks]);
        const days = [];
        let dayIndex = 0;
        for (const recipe of allPicks) {
            const span = recipe.daysCovered;
            for (let i = 0; i < span; i++) {
                days.push({
                    dayIndex,
                    recipe: { ...recipe },
                    spanStart: dayIndex - i,
                    spanLength: span,
                    custom: false,
                });
                dayIndex++;
            }
        }
        return { days, generatedAt: new Date().toISOString() };
    }

    return null;
}

export function sampleAlternatives(recipes, setup, remainingSpan, count = ALT_SAMPLE_SIZE) {
    const pool = recipes.filter(r => recipeMatches(r, setup) && r.daysCovered <= remainingSpan);
    return shuffle(pool).slice(0, count);
}
