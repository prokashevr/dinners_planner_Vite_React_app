import { useState } from 'react';
import { proteinLabel } from '../lib/planner.js';
import RecipeForm from './RecipeForm.jsx';

export default function RecipeList({ recipes, loading, error, addRecipe, updateRecipe, deleteRecipe, onSignOut }) {
    const [mode, setMode] = useState('list');
    const [editing, setEditing] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [confirmDeleteId, setConfirmDeleteId] = useState(null);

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
                <p className="hero-sub">{recipes.length} recipe{recipes.length === 1 ? '' : 's'} in your library.</p>
            </header>

            {error && <div className="error-banner">{error}</div>}

            <div className="plan-actions" style={{ marginBottom: 18 }}>
                <button type="button" className="btn btn-primary btn-block" onClick={startAdd}>
                    Add recipe
                </button>
            </div>

            {loading && <p className="field-hint">Loading…</p>}

            <ul className="day-list">
                {recipes.map((r) => (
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
