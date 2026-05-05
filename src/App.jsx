import { useState } from 'react';
import { supabase, supabaseConfigured } from './lib/supabase.js';
import { useAuth } from './hooks/useAuth.js';
import { useRecipes } from './hooks/useRecipes.js';
import { usePlannerState } from './hooks/usePlannerState.js';
import AuthView from './components/AuthView.jsx';
import SetupView from './components/SetupView.jsx';
import PlanView from './components/PlanView.jsx';
import RecipeList from './components/RecipeList.jsx';

export default function App() {
    if (!supabaseConfigured) {
        return (
            <main className="app">
                <header className="hero">
                    <h1>Dinner Planner</h1>
                    <p className="hero-sub">Configuration needed.</p>
                </header>
                <div className="error-banner">
                    Missing Supabase config. Copy <code>.env.example</code> to <code>.env</code> and set
                    <code> VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then restart the dev server.
                </div>
            </main>
        );
    }

    return (
        <main className="app">
            <AppInner />
        </main>
    );
}

function AppInner() {
    const { user, loading } = useAuth();
    const recipesApi = useRecipes(user);
    const planner = usePlannerState();
    const [tab, setTab] = useState('planner');

    if (loading) {
        return <p className="field-hint">Loading…</p>;
    }

    if (!user) {
        return <AuthView />;
    }

    const handleSignOut = async () => {
        await supabase.auth.signOut();
    };

    return (
        <>
            <nav className="tabs" role="tablist">
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'planner'}
                    className={`tab${tab === 'planner' ? ' is-active' : ''}`}
                    onClick={() => setTab('planner')}
                >
                    Planner
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'recipes'}
                    className={`tab${tab === 'recipes' ? ' is-active' : ''}`}
                    onClick={() => setTab('recipes')}
                >
                    Recipes
                </button>
            </nav>

            {tab === 'planner' && (
                planner.state.view === 'setup' ? (
                    <SetupView
                        recipes={recipesApi.recipes}
                        setup={planner.state.setup}
                        setSetup={planner.setSetup}
                        setPlan={planner.setPlan}
                        setView={planner.setView}
                    />
                ) : (
                    <PlanView
                        plan={planner.state.plan}
                        setup={planner.state.setup}
                        recipes={recipesApi.recipes}
                        setView={planner.setView}
                        setPlan={planner.setPlan}
                        replaceDay={planner.replaceDay}
                        resetPlan={planner.resetPlan}
                        markSaved={planner.markSaved}
                        savedAt={planner.state.savedAt}
                    />
                )
            )}

            {tab === 'recipes' && (
                <RecipeList
                    recipes={recipesApi.recipes}
                    loading={recipesApi.loading}
                    error={recipesApi.error}
                    addRecipe={recipesApi.addRecipe}
                    updateRecipe={recipesApi.updateRecipe}
                    deleteRecipe={recipesApi.deleteRecipe}
                    onSignOut={handleSignOut}
                />
            )}
        </>
    );
}
