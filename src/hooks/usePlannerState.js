import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'dinnerPlanner_v3';

const DEFAULT_STATE = {
    view: 'setup',
    setup: {
        totalDays: 7,
        cookingEvenings: 4,
        proteins: [],
        allowComplex: false,
        katyaEvenings: 2,
        romaEvenings: 2,
    },
    plan: null,
    savedAt: null,
};

function loadInitial() {
    if (typeof localStorage === 'undefined') return DEFAULT_STATE;
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return DEFAULT_STATE;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return DEFAULT_STATE;
        return {
            ...DEFAULT_STATE,
            ...parsed,
            setup: { ...DEFAULT_STATE.setup, ...(parsed.setup || {}) },
        };
    } catch {
        return DEFAULT_STATE;
    }
}

export function usePlannerState() {
    const [state, setState] = useState(loadInitial);
    const stateRef = useRef(state);
    stateRef.current = state;

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {}
    }, [state]);

    const setView = useCallback((view) => {
        setState((prev) => ({ ...prev, view }));
    }, []);

    const setSetup = useCallback((updater) => {
        setState((prev) => ({
            ...prev,
            setup: typeof updater === 'function' ? updater(prev.setup) : { ...prev.setup, ...updater },
        }));
    }, []);

    const setPlan = useCallback((plan) => {
        setState((prev) => ({ ...prev, plan, savedAt: null }));
    }, []);

    const replaceDay = useCallback((dayIndex, replacementFn) => {
        setState((prev) => {
            if (!prev.plan) return prev;
            const days = prev.plan.days.map((d) => ({ ...d }));
            replacementFn(days, dayIndex);
            return { ...prev, plan: { ...prev.plan, days }, savedAt: null };
        });
    }, []);

    const markSaved = useCallback(() => {
        setState((prev) => ({ ...prev, savedAt: new Date().toISOString() }));
    }, []);

    const resetPlan = useCallback(() => {
        setState((prev) => ({ ...prev, plan: null, savedAt: null, view: 'setup' }));
    }, []);

    return { state, setView, setSetup, setPlan, replaceDay, markSaved, resetPlan };
}
