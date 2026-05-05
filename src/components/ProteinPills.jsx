import { proteinLabel } from '../lib/planner.js';

export default function ProteinPills({ available, selected, onToggle }) {
    if (!available.length) {
        return <p className="field-hint">No proteins available yet — add some recipes first.</p>;
    }
    return (
        <div className="pills" role="group" aria-label="Proteins">
            {available.map((p) => {
                const on = selected.includes(p);
                return (
                    <button
                        key={p}
                        type="button"
                        className={`pill${on ? ' is-on' : ''}`}
                        onClick={() => onToggle(p)}
                    >
                        {proteinLabel(p)}
                    </button>
                );
            })}
        </div>
    );
}
