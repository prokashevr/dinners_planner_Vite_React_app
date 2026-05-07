import { useMemo, useState } from 'react';
import { proteinLabel } from '../lib/planner.js';
import RecipeForm from './RecipeForm.jsx';

export default function RecipeList({ recipes, loading, error, addRecipe, updateRecipe, deleteRecipe, onSignOut }) {
    const [mode, setMode] = useState('list');
    const [editing, setEditing] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);
    const [query, setQuery] = useState('');

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return recipes;
        return recipes.filter((r) => {
            if (r.name && r.name.toLowerCase().includes(q)) return true;
            if (r.ingredients && r.ingredients.toLowerCase().includes(q)) return true;
            return (r.proteins || []).some((p) => proteinLabel(p).toLowerCase().includes(q) || p.toLowerCase().includes(q));
        });
    }, [recipes, query]);

    const startAdd = () => {
        setEditing(null);
        setMode('add');
    };

    const startEdit = (recipe) => {
        setEditing(recipe);
        setMode('edit');
    };

    const cancel = () => {
        setEditing(null);
        setMode('list');
    };

    const handleAdd = async (recipe) => {
        setSubmitting(true);
        try {
            await addRecipe(recipe);
            setMode('list');
        } finally {
            setSubmitting(false);
        }
    };

    const handleUpdate = async (recipe) => {
        setSubmitting(true);
        try {
            await updateRecipe(editing.id, recipe);
            setMode('list');
            setEditing(null);
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id) => {
        await deleteRecipe(id);
        setConfirmDeleteId(null);
    };

    if (mode === 'add') {
        return (
            <section className="view">
                <header className="plan-header">
                    <button type="button" className="btn-link" onClick={cancel}>‹ Back</button>
                    <h2 className="plan-title">New recipe</h2>
                    <span />
                </header>
                <RecipeForm
                    recipes={recipes}
                    onSubmit={handleAdd}
                    onCancel={cancel}
                    submitting={submitting}
                />
            </section>
        );
    }

    if (mode === 'edit' && editing) {
        return (
            <section className="view">
                <header className="plan-header">
                    <button type="button" className="btn-link" onClick={cancel}>‹ Back</button>
                    <h2 className="plan-title">Edit recipe</h2>
                    <span />
                </header>
                <RecipeForm
                    initial={editing}
                    recipes={recipes}
                    onSubmit={handleUpdate}
                    onCancel={cancel}
                    submitting={submitting}
                />
            </section>
        );
    }

    return (
        <section className="view">
            <header className="hero">
                <h1>Recipes</h1>
                <p className="hero-sub">
                    {query.trim()
                        ? `${filtered.length} of ${recipes.length} recipe${recipes.length === 1 ? '' : 's'}`
                        : `${recipes.length} recipe${recipes.length === 1 ? '' : 's'} in your library.`}
                </p>
            </header>

            {error && <div className="error-banner">{error}</div>}

            <div className="plan-actions" style={{ marginBottom: 18 }}>
                <button type="button" className="btn btn-primary btn-block" onClick={startAdd}>
                    Add recipe
                </button>
            </div>

            {recipes.length > 0 && (
                <div className="field">
                    <input
                        type="search"
                        className="text-input"
                        placeholder="Search by name, ingredient, or protein…"
                        aria-label="Search recipes"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                </div>
            )}

            {loading && <p className="field-hint">Loading…</p>}

            {!loading && query.trim() && filtered.length === 0 && (
                <p className="field-hint">No recipes match “{query.trim()}”.</p>
            )}

            <ul className="day-list">
                {filtered.map((r) => (
                    <li key={r.id} className="day-card">
                        <div className="day-card-head">
                            <span className="day-label">{r.author || '—'}</span>
                            <span className="day-card-chevron" aria-hidden="true">›</span>
                        </div>
                        <p className="day-name">{r.name}</p>
                        <div className="day-tags">
                            {(r.proteins || []).map((p) => (
                                <span key={p} className={p === 'vegetarian' ? 'tag tag-veg' : 'tag'}>
                                    {proteinLabel(p)}
                                </span>
                            ))}
                            {r.complexity === 'complex' && <span className="tag tag-complex">Complex</span>}
                            <span className="tag">{r.daysCovered}d</span>
                        </div>
                        <div className="plan-actions">
                            <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={() => startEdit(r)}
                            >
                                Edit
                            </button>
                            {confirmDeleteId === r.id ? (
                                <button
                                    type="button"
                                    className="btn btn-danger-soft btn-sm"
                                    onClick={() => handleDelete(r.id)}
                                >
                                    Confirm delete
                                </button>
                            ) : (
                                <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={() => setConfirmDeleteId(r.id)}
                                >
                                    Delete
                                </button>
                            )}
                        </div>
                    </li>
                ))}
            </ul>

            {onSignOut && (
                <button type="button" className="btn-link" onClick={onSignOut}>
                    Sign out
                </button>
            )}
        </section>
    );
}
