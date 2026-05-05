import { useEffect, useRef, useState } from 'react';
import { proteinLabel, sampleAlternatives } from '../lib/planner.js';

export default function DayCard({
    card,
    isEditing,
    setup,
    recipes,
    onToggleEdit,
    onApplyAlt,
    onApplyCustom,
    onClearDay,
}) {
    const d = card.day;
    const dayLabel =
        card.firstIndex === card.lastIndex
            ? `Day ${card.firstIndex + 1}`
            : `Day ${card.firstIndex + 1}–${card.lastIndex + 1}`;
    const isEmpty = !d || !d.recipe;
    const isCustom = !isEmpty && d.custom;

    const tags = [];
    if (!isEmpty && !isCustom) {
        const r = d.recipe;
        if (r.author) {
            tags.push(
                <span key="author" className={`tag tag-author-${r.author.toLowerCase()}`}>
                    {r.author}
                </span>,
            );
        }
        (r.proteins || []).forEach((p) => {
            tags.push(
                <span key={`p-${p}`} className={p === 'vegetarian' ? 'tag tag-veg' : 'tag'}>
                    {proteinLabel(p)}
                </span>,
            );
        });
        if (r.complexity === 'complex') {
            tags.push(<span key="complex" className="tag tag-complex">Complex</span>);
        }
        if (d.spanLength > 1) {
            tags.push(<span key="span" className="tag">{d.spanLength}d</span>);
        }
    }
    if (isCustom) tags.push(<span key="custom" className="tag">Custom</span>);

    const cls = [
        'day-card',
        isEmpty ? 'is-empty' : '',
        isCustom ? 'is-custom' : '',
        isEditing ? 'is-editing' : '',
    ].filter(Boolean).join(' ');

    return (
        <li className={cls} data-day-index={card.firstIndex}>
            <div className="day-card-head" onClick={() => onToggleEdit(card.firstIndex)} style={{ cursor: 'pointer' }}>
                <span className="day-label">{dayLabel}</span>
                <span className="day-card-chevron" aria-hidden="true">{isEditing ? '×' : '+'}</span>
            </div>

            {isEmpty ? (
                <p className="day-name day-name-empty">No meal</p>
            ) : (
                <>
                    <p className="day-name">{d.recipe.name}</p>
                    <div className="day-tags">{tags}</div>
                </>
            )}

            {isEditing && (
                <EditPanel
                    dayIndex={card.firstIndex}
                    daysLength={card.daysLength}
                    setup={setup}
                    recipes={recipes}
                    onApplyAlt={onApplyAlt}
                    onApplyCustom={onApplyCustom}
                    onClearDay={onClearDay}
                />
            )}
        </li>
    );
}

function EditPanel({ dayIndex, daysLength, setup, recipes, onApplyAlt, onApplyCustom, onClearDay }) {
    const remainingSpan = daysLength - dayIndex;
    const [alts, setAlts] = useState(() => sampleAlternatives(recipes, setup, remainingSpan));
    const [customText, setCustomText] = useState('');
    const inputRef = useRef(null);

    useEffect(() => {
        const t = setTimeout(() => {
            inputRef.current?.focus({ preventScroll: true });
        }, 60);
        return () => clearTimeout(t);
    }, []);

    const shuffleAlts = () => {
        setAlts(sampleAlternatives(recipes, setup, remainingSpan));
    };

    const handleSetCustom = () => {
        const v = customText.trim();
        if (!v) return;
        onApplyCustom(dayIndex, v);
    };

    return (
        <div className="day-edit-panel">
            <div className="alts-head">
                <span className="alts-label">Alternatives</span>
                <button type="button" className="btn-link btn-link-sm" onClick={shuffleAlts}>Shuffle</button>
            </div>
            <ul className="alt-list">
                {alts.length === 0 ? (
                    <li className="alt-empty">No alternatives match these constraints.</li>
                ) : (
                    alts.map((r, i) => (
                        <li
                            key={r.id || i}
                            className="alt-item"
                            onClick={() => onApplyAlt(dayIndex, r)}
                        >
                            <span className="alt-name">{r.name}</span>
                            <div className="alt-meta">
                                <span className={`tag tag-author-${(r.author || '').toLowerCase()}`}>{r.author}</span>
                                {(r.proteins || []).map((p) => (
                                    <span key={p} className={p === 'vegetarian' ? 'tag tag-veg' : 'tag'}>
                                        {proteinLabel(p)}
                                    </span>
                                ))}
                                <span className="tag">{r.daysCovered}d</span>
                            </div>
                        </li>
                    ))
                )}
            </ul>
            <div className="custom-row">
                <input
                    ref={inputRef}
                    type="text"
                    className="custom-meal-input"
                    placeholder="Or type your own…"
                    value={customText}
                    onChange={(e) => setCustomText(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                            e.preventDefault();
                            handleSetCustom();
                        }
                    }}
                    maxLength={80}
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={handleSetCustom}>Set</button>
            </div>
            <button
                type="button"
                className="btn btn-danger-soft btn-block btn-sm"
                onClick={() => onClearDay(dayIndex)}
            >
                Remove this day
            </button>
        </div>
    );
}
