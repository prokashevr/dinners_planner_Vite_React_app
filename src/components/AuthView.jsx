import { useState } from 'react';
import { supabase } from '../lib/supabase.js';

export default function AuthView() {
    const [mode, setMode] = useState('magic');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [status, setStatus] = useState(null);
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleMagicLink = async (e) => {
        e.preventDefault();
        if (!supabase) return;
        setLoading(true);
        setError(null);
        setStatus(null);
        const { error: err } = await supabase.auth.signInWithOtp({
            email,
            options: { emailRedirectTo: window.location.origin },
        });
        setLoading(false);
        if (err) setError(err.message);
        else setStatus('Check your email for the magic link.');
    };

    const handlePassword = async (e) => {
        e.preventDefault();
        if (!supabase) return;
        setLoading(true);
        setError(null);
        setStatus(null);
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        setLoading(false);
        if (err) setError(err.message);
    };

    const handleSignUp = async () => {
        if (!supabase) return;
        setLoading(true);
        setError(null);
        setStatus(null);
        const { error: err } = await supabase.auth.signUp({ email, password });
        setLoading(false);
        if (err) setError(err.message);
        else setStatus('Account created. Check your email to confirm.');
    };

    return (
        <section className="view">
            <header className="hero">
                <h1>Dinner Planner</h1>
                <p className="hero-sub">Sign in to load your recipes.</p>
            </header>

            <form
                className="form"
                onSubmit={mode === 'magic' ? handleMagicLink : handlePassword}
                noValidate
            >
                <div className="field">
                    <label htmlFor="auth-email">Email</label>
                    <input
                        id="auth-email"
                        type="email"
                        className="text-input"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>

                {mode === 'password' && (
                    <div className="field">
                        <label htmlFor="auth-password">Password</label>
                        <input
                            id="auth-password"
                            type="password"
                            className="text-input"
                            autoComplete="current-password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                        />
                    </div>
                )}

                {error && <div className="error-banner">{error}</div>}
                {status && <div className="saved-flash">{status}</div>}

                <button
                    type="submit"
                    className="btn btn-primary btn-block"
                    disabled={loading || !email || (mode === 'password' && !password)}
                >
                    {mode === 'magic' ? 'Send magic link' : 'Sign in'}
                </button>

                {mode === 'password' && (
                    <button
                        type="button"
                        className="btn btn-ghost btn-block"
                        onClick={handleSignUp}
                        disabled={loading || !email || !password}
                    >
                        Create account
                    </button>
                )}

                <button
                    type="button"
                    className="btn-link"
                    onClick={() => {
                        setMode(mode === 'magic' ? 'password' : 'magic');
                        setError(null);
                        setStatus(null);
                    }}
                >
                    {mode === 'magic' ? 'Use email + password instead' : 'Use magic link instead'}
                </button>
            </form>
        </section>
    );
}
