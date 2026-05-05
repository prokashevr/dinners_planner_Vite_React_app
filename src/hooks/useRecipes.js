import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { fromDbRecipe, toDbRecipe } from '../lib/recipeMapper.js';

export function useRecipes(user) {
    const [recipes, setRecipes] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const loadRecipes = useCallback(async () => {
        if (!supabase || !user) return;
        setLoading(true);
        setError(null);
        const { data, error: err } = await supabase
            .from('recipes')
            .select('*')
            .order('name', { ascending: true });
        if (err) {
            setError(err.message);
            setRecipes([]);
        } else {
            setRecipes((data || []).map(fromDbRecipe));
        }
        setLoading(false);
    }, [user]);

    useEffect(() => {
        if (user) loadRecipes();
        else setRecipes([]);
    }, [user, loadRecipes]);

    const addRecipe = useCallback(async (recipe) => {
        if (!supabase || !user) throw new Error('Not signed in');
        const row = toDbRecipe(recipe, user.id);
        const { data, error: err } = await supabase
            .from('recipes')
            .insert(row)
            .select()
            .single();
        if (err) throw err;
        const next = fromDbRecipe(data);
        setRecipes((prev) => [...prev, next].sort((a, b) => a.name.localeCompare(b.name)));
        return next;
    }, [user]);

    const updateRecipe = useCallback(async (id, recipe) => {
        if (!supabase || !user) throw new Error('Not signed in');
        const row = toDbRecipe(recipe, user.id);
        delete row.user_id;
        const { data, error: err } = await supabase
            .from('recipes')
            .update(row)
            .eq('id', id)
            .select()
            .single();
        if (err) throw err;
        const next = fromDbRecipe(data);
        setRecipes((prev) =>
            prev.map((r) => (r.id === id ? next : r)).sort((a, b) => a.name.localeCompare(b.name)),
        );
        return next;
    }, [user]);

    const deleteRecipe = useCallback(async (id) => {
        if (!supabase || !user) throw new Error('Not signed in');
        const { error: err } = await supabase.from('recipes').delete().eq('id', id);
        if (err) throw err;
        setRecipes((prev) => prev.filter((r) => r.id !== id));
    }, [user]);

    return { recipes, loading, error, loadRecipes, addRecipe, updateRecipe, deleteRecipe };
}
