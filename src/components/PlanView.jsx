import { useEffect, useState } from 'react';
import { generatePlan } from '../lib/planner.js';
import DayCard from './DayCard.jsx';

function collapseSpans(days) {
    const cards = [];
    let i = 0;
    while (i < days.length) {
        const d = days[i];
        const start = i;
        let end = i;
        if (d && d.recipe && d.spanLength > 1 && !d.custom) {
            while (
                end + 1 < days.length &&
                days[end + 1] &&
                days[end + 1].recipe &&
                days[end + 1].recipe.id === d.recipe.id &&
                days[end + 1].spanStart === d.spanStart &&
                !days[end + 1].custom
            ) {
                end++;
            }
        }
        cards.push({ firstIndex: start, lastIndex: end, day: d, daysLength: days.length });
        i = end + 1;
    }
    return cards;
}

export default function PlanView({
    plan,
    setup,
    recipes,
    setView,
    setPlan,
    replaceDay,
    resetPlan,
    markSaved,
    savedAt,
}) {
    const [editingIndex, setEditingIndex] = useState(null);
    const [showSavedFlash, setShowSavedFlash] = useState(false);

    useEffect(() => {
        if (!savedAt) return;
        setShowSavedFlash(true);
        const t = setTimeout(() => setShowSavedFlash(false), 1400);
        return () => clearTimeout(t);
    }, [savedAt]);

    if (!plan) return null;

    const cards = collapseSpans(plan.days);
    const summary = `${setup.totalDays} days · Katya ${setup.katyaEvenings} / Roma ${setup.romaEvenings} evenings`;

    const toggleEdit = (idx) => {
        setEditingIndex((cur) => (cur === idx ? null : idx));
    };

    const handleRegenerate = () => {
        const next = generatePlan(recipes, setup);
        if (next) {
            setPlan(next);
            setEditingIndex(null);
        }
    };

    const applyAlt = (dayIndex, recipe) => {
        replaceDay(dayIndex, (days) => {
            clearTrailingSpanFrom(days, dayIndex);
            const span = recipe.daysCovered;
            const remaining = days.length - dayIndex;
            const used = Math.min(span, remaining);
            for (let i = 0; i < used; i++) {
                days[dayIndex + i] = {
                    dayIndex: dayIndex + i,
                    recipe: { ...recipe },
                    spanStart: dayIndex,
                    spanLength: used,
                    custom: false,
                };
            }
        });
        setEditingIndex(null);
    };

    const applyCustom = (dayIndex, name) => {
        replaceDay(dayIndex, (days) => {
            clearTrailingSpanFrom(days, dayIndex);
            days[dayIndex] = {
                dayIndex,
                recipe: {
                    id: `custom-${dayIndex}`,
                    name,
                    proteins: [],
                    complexity: 'simple',
                    daysCovered: 1,
                    author: '',
                },
                spanStart: dayIndex,
                spanLength: 1,
                custom: true,
            };
        });
        setEditingIndex(null);
    };

    const clearDay = (dayIndex) => {
        replaceDay(dayIndex, (days) => {
            clearTrailingSpanFrom(days, dayIndex);
        });
        setEditingIndex(null);
    };

    return (
        <section className="view">
            <header className="plan-header">
                <button
                    type="button"
                    className="btn-link"
                    aria-label="Edit setup"
                    onClick={() => setView('setup')}
                >
                    ‹ Edit
                </button>
                <h2 className="plan-title">Your week</h2>
                <button
                    type="button"
                    className="btn-link"
                    aria-label="Save plan"
                    onClick={markSaved}
                >
                    Save
                </button>
            </header>

            <p className="plan-summary">{summary}</p>
            {showSavedFlash && <div className="saved-flash">Saved.</div>}

            <ol className="day-list">
                {cards.map((card) => (
                    <DayCard
                        key={card.firstIndex}
                        card={card}
                        isEditing={editingIndex === card.firstIndex}
                        setup={setup}
                        recipes={recipes}
                        onToggleEdit={toggleEdit}
                        onApplyAlt={applyAlt}
                        onApplyCustom={applyCustom}
                        onClearDay={clearDay}
                    />
                ))}
            </ol>

            <div className="plan-actions">
                <button type="button" className="btn btn-ghost" onClick={handleRegenerate}>
                    Regenerate
                </button>
                <button type="button" className="btn btn-ghost" onClick={resetPlan}>
                    New plan
                </button>
            </div>
        </section>
    );
}

function clearTrailingSpanFrom(days, dayIndex) {
    const day = days[dayIndex];
    if (!day || !day.recipe) {
        emptyDay(days, dayIndex);
        return;
    }
    const start = day.custom ? dayIndex : day.spanStart;
    const length = day.custom ? 1 : day.spanLength;
    for (let i = start; i < start + length && i < days.length; i++) {
        emptyDay(days, i);
    }
}

function emptyDay(days, dayIndex) {
    days[dayIndex] = {
        dayIndex,
        recipe: null,
        spanStart: dayIndex,
        spanLength: 1,
        custom: false,
    };
}
