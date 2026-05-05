export default function Stepper({ value, onChange, min = 0, max = 99, ariaLabel }) {
    const dec = () => onChange(Math.max(min, value - 1));
    const inc = () => onChange(Math.min(max, value + 1));
    return (
        <div className="stepper">
            <button
                type="button"
                className="step-btn"
                onClick={dec}
                disabled={value <= min}
                aria-label={ariaLabel ? `Decrease ${ariaLabel}` : 'Decrease'}
            >
                −
            </button>
            <input type="number" value={value} readOnly tabIndex={-1} />
            <button
                type="button"
                className="step-btn"
                onClick={inc}
                disabled={value >= max}
                aria-label={ariaLabel ? `Increase ${ariaLabel}` : 'Increase'}
            >
                +
            </button>
        </div>
    );
}
