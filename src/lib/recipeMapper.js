export function fromDbRecipe(row) {
    return {
        id: row.id,
        name: row.name,
        author: row.author,
        proteins: row.proteins || [],
        complexity: row.complexity,
        daysCovered: row.days_covered,
        ingredients: row.ingredients || '',
        instructions: row.instructions || '',
        sourceUrl: row.source_url || '',
    };
}

export function toDbRecipe(recipe, userId) {
    const row = {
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
    if (recipe.id && !String(recipe.id).startsWith('recipe-')) {
        row.id = recipe.id;
    }
    return row;
}
