import { useMemo, useState } from 'react';
import { PROTEIN_LABELS, uniqueProteins } from '../lib/planner.js';
import ProteinPills from './ProteinPills.jsx';
import Stepper from './Stepper.jsx';

const EMPTY = {
    name: '',
    author: 'Roma',
    proteins: [],
    complexity: 'simple',
    daysCovered: 1,
    ingredients: '',
    instructions: '',
    sourceUrl: '',
};

export default function RecipeForm({ initial, recipes, onSubmit, onCancel, submitting }) {
    const [form, setForm] = useState(() => ({ ...EMPTY, ...(initial || {}) }));
    const [error, setError] = useState(null);

    const availableProteins = useMemo(() => {
        const known = Object.keys(PROTEIN_LABELS);
        const fromRecipes = uniqueProteins(recipes || []);
        const merged = [...known];
        fromRecipes.forEach((p) => { if (!merged.includes(p)) merged.push(p); });
        return merged;
    }, [recipes]);

    const update = (patch) => setForm((f) => ({ ...f, ...patch }));

    const toggleProtein = (p) => {
        const list = form.proteins.slice();
        const idx = list.indexOf(p);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(p);
        update({ proteins: list });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!form.name.trim()) {
            setError('Name is required.');
            return;
        }
        setError(null);
        try {
            await onSubmit({ ...form, name: form.name.trim() });
        } catch (err) {
            setError(err.message || 'Failed to save recipe.');
        }
    };

    return (
        <form className="form" onSubmit={handleSubmit} noValidate>
            <div className="field">
                <label htmlFor="recipe-name">Name</label>
                <input
                    id="recipe-name"
                    type="text"
                    className="text-input"
                    value={form.name}
                    onChange={(e) => update({ name: e.target.value })}
                    maxLength={120}
                    required
                />
            </div>

            <div className="field">
                <label>Cook</label>
                <div className="pills">
                    {['Katya', 'Roma'].map((a) => (
                        <button
                            key={a}
                            type="button"
                            className={`pill${form.author === a ? ' is-on' : ''}`}
                            onClick={() => update({ author: a })}
                        >
                            {a}
                        </button>
                    ))}
                </div>
            </div>

            <div className="field">
                <label>Proteins</label>
                <ProteinPills
                    available={availableProteins}
                    selected={form.proteins}
                    onToggle={toggleProtein}
                />
            </div>

            <div className="field">
                <label>Complexity</label>
                <div className="pills">
                    {['simple', 'medium', 'complex'].map((c) => (
                        <button
                            key={c}
                            type="button"
                            className={`pill${form.complexity === c ? ' is-on' : ''}`}
                            onClick={() => update({ complexity: c })}
                        >
                            {c[0].toUpperCase() + c.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            <div className="field">
                <label>Days covered</label>
                <p className="field-hint">1 = single dinner, 2 = leftovers fill another day.</p>
                <Stepper
                    value={form.daysCovered}
                    onChange={(n) => update({ daysCovered: n })}
                    min={1}
                    max={2}
                    ariaLabel="days covered"
                />
            </div>

            <div className="field">
                <label htmlFor="recipe-ingredients">Ingredients</label>
                <textarea
                    id="recipe-ingredients"
                    className="text-input"
                    rows={4}
                    value={form.ingredients}
                    onChange={(e) => update({ ingredients: e.target.value })}
                />
            </div>

            <div className="field">
                <label htmlFor="recipe-instructions">Instructions</label>
                <textarea
                    id="recipe-instructions"
                    className="text-input"
                    rows={5}
                    value={form.instructions}
                    onChange={(e) => update({ instructions: e.target.value })}
                />
            </div>

            <div className="field">
                <label htmlFor="recipe-source">Source URL</label>
                <input
                    id="recipe-source"
                    type="url"
                    className="text-input"
                    value={form.sourceUrl}
                    onChange={(e) => update({ sourceUrl: e.target.value })}
                    placeholder="https://…"
                />
            </div>

            {error && <div className="error-banner">{error}</div>}

            <div className="plan-actions">
                <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={submitting}>
                    Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                    {submitting ? 'Saving…' : 'Save recipe'}
                </button>
            </div>
        </form>
    );
}
