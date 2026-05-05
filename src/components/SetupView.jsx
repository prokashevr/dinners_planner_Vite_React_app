import { useMemo, useRef, useState } from 'react';
import { MAX_DAYS, MIN_DAYS, generatePlan, uniqueProteins } from '../lib/planner.js';
import ProteinPills from './ProteinPills.jsx';
import Stepper from './Stepper.jsx';

function clamp(n, lo, hi) {
    return Math.max(lo, Math.min(hi, n));
}

export default function SetupView({ recipes, setup, setSetup, setPlan, setView }) {
    const [error, setError] = useState(null);
    // Track which side the user moved last so auto-balance favors the other side.
    const lastSplitTouched = useRef('romaEvenings');

    const proteins = useMemo(() => uniqueProteins(recipes), [recipes]);

    const errors = [];
    if (setup.cookingEvenings > setup.totalDays) errors.push('Cooking evenings can’t exceed total days.');
    if (setup.cookingEvenings < 1) errors.push('Need at least one cooking evening.');
    if (setup.katyaEvenings + setup.romaEvenings !== setup.cookingEvenings) {
        errors.push(
            `Cook evenings must sum to ${setup.cookingEvenings} (currently ${setup.katyaEvenings + setup.romaEvenings}).`,
        );
    }
    const validationError = errors[0];

    const setTotalDays = (n) => {
        const next = { ...setup };
        next.totalDays = clamp(n, MIN_DAYS, MAX_DAYS);
        if (next.cookingEvenings > next.totalDays) {
            next.cookingEvenings = next.totalDays;
            rebalance(next);
        }
        setSetup(next);
    };

    const setCookingEvenings = (n) => {
        const next = { ...setup };
        next.cookingEvenings = clamp(n, 1, setup.totalDays);
        rebalance(next);
        setSetup(next);
    };

    const setKatyaEvenings = (n) => {
        const next = { ...setup };
        next.katyaEvenings = clamp(n, 0, setup.cookingEvenings);
        next.romaEvenings = clamp(setup.cookingEvenings - next.katyaEvenings, 0, setup.cookingEvenings);
        lastSplitTouched.current = 'katyaEvenings';
        setSetup(next);
    };

    const setRomaEvenings = (n) => {
        const next = { ...setup };
        next.romaEvenings = clamp(n, 0, setup.cookingEvenings);
        next.katyaEvenings = clamp(setup.cookingEvenings - next.romaEvenings, 0, setup.cookingEvenings);
        lastSplitTouched.current = 'romaEvenings';
        setSetup(next);
    };

    function rebalance(s) {
        const sum = s.katyaEvenings + s.romaEvenings;
        const diff = s.cookingEvenings - sum;
        if (diff === 0) return;
        const target = lastSplitTouched.current === 'katyaEvenings' ? 'romaEvenings' : 'katyaEvenings';
        s[target] = clamp(s[target] + diff, 0, s.cookingEvenings);
        const stillOff = s.cookingEvenings - (s.katyaEvenings + s.romaEvenings);
        if (stillOff !== 0) {
            const other = target === 'katyaEvenings' ? 'romaEvenings' : 'katyaEvenings';
            s[other] = clamp(s[other] + stillOff, 0, s.cookingEvenings);
        }
    }

    const toggleProtein = (p) => {
        const list = setup.proteins.slice();
        const idx = list.indexOf(p);
        if (idx >= 0) list.splice(idx, 1);
        else list.push(p);
        setSetup({ proteins: list });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (validationError) return;
        const plan = generatePlan(recipes, setup);
        if (!plan) {
            setError('No plan matches those constraints. Try fewer cooking evenings, more proteins, or allow complex recipes.');
            return;
        }
        setError(null);
        setPlan(plan);
        setView('plan');
    };

    return (
        <section className="view">
            <header className="hero">
                <h1>Dinner Planner</h1>
                <p className="hero-sub">Plan a week of dinners from your recipe library.</p>
            </header>

            <form className="form" onSubmit={handleSubmit} noValidate>
                <div className="field">
                    <label>How many days?</label>
                    <Stepper
                        value={setup.totalDays}
                        onChange={setTotalDays}
                        min={MIN_DAYS}
                        max={MAX_DAYS}
                        ariaLabel="total days"
                    />
                </div>

                <div className="field">
                    <label>Cooking evenings</label>
                    <p className="field-hint">Some recipes cover two days, so this can be smaller than the day count.</p>
                    <Stepper
                        value={setup.cookingEvenings}
                        onChange={setCookingEvenings}
                        min={1}
                        max={setup.totalDays}
                        ariaLabel="cooking evenings"
                    />
                </div>

                <div className="field">
                    <label>Preferred proteins</label>
                    <p className="field-hint">Pick one or more. Leave empty for any.</p>
                    <ProteinPills
                        available={proteins}
                        selected={setup.proteins}
                        onToggle={toggleProtein}
                    />
                </div>

                <div className="field">
                    <label className="toggle">
                        <input
                            type="checkbox"
                            checked={setup.allowComplex}
                            onChange={(e) => setSetup({ allowComplex: e.target.checked })}
                        />
                        <span className="toggle-track" aria-hidden="true"></span>
                        <span className="toggle-text">
                            <span className="toggle-title">Allow complex recipes</span>
                            <span className="toggle-sub">Off = quick weeknight meals only</span>
                        </span>
                    </label>
                </div>

                <div className="field">
                    <label>Cook split</label>
                    <p className="field-hint">How many evenings each cook takes. They sum to the cooking evenings count.</p>
                    <div className="split">
                        <div className="split-side">
                            <span className="split-name">Katya</span>
                            <Stepper
                                value={setup.katyaEvenings}
                                onChange={setKatyaEvenings}
                                min={0}
                                max={setup.cookingEvenings}
                                ariaLabel="Katya evenings"
                            />
                        </div>
                        <div className="split-divider" aria-hidden="true">/</div>
                        <div className="split-side">
                            <span className="split-name">Roma</span>
                            <Stepper
                                value={setup.romaEvenings}
                                onChange={setRomaEvenings}
                                min={0}
                                max={setup.cookingEvenings}
                                ariaLabel="Roma evenings"
                            />
                        </div>
                    </div>
                </div>

                {(validationError || error) && (
                    <div className="error-banner">{validationError || error}</div>
                )}

                <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={Boolean(validationError) || recipes.length === 0}
                >
                    Generate plan
                </button>
                {recipes.length === 0 && (
                    <p className="field-hint">Add some recipes first in the Recipes tab.</p>
                )}
            </form>
        </section>
    );
}
