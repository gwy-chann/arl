'use client';

import { useActionState, useState } from 'react';
import { loginAction } from './actions';
import type { LoginFormState } from '@/specs/001-supabase-ssr-auth/contracts/auth-contracts';

interface LoginFormProps {
  redirectTo?: string;
}

const initialState: LoginFormState = {
  email: '',
  username: 'admin',
  error: null,
  success: false,
};

export function LoginForm({ redirectTo = '/dashboard' }: Readonly<LoginFormProps>) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={formAction} className="login-form">
      <input type="hidden" name="redirectTo" value={redirectTo} />

      <h2>Log in</h2>
      <p className="sub">Administrator access only.</p>

      {state?.error && (
        <div
          role="alert"
          aria-live="polite"
          className="mb-5.5 p-3.5 rounded-lg bg-danger-light border border-danger-border text-danger text-sm flex items-start gap-2.5 transition-all"
        >
          <svg
            className="w-5 h-5 shrink-0 mt-0.5 text-danger"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <span className="font-medium leading-relaxed">{state.error}</span>
        </div>
      )}

      <div className="field">
        <label htmlFor="u">Username</label>
        <input
          id="u"
          name="username"
          type="text"
          defaultValue={state?.username || state?.email || 'admin'}
          autoComplete="username"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="pw">Password</label>
        <div className="relative">
          <input
            id="pw"
            name="password"
            type={showPassword ? 'text' : 'password'}
            defaultValue="password123"
            autoComplete="current-password"
            style={{ paddingRight: '48px' }}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center justify-center px-3.5 text-text-muted hover:text-text-primary transition-colors cursor-pointer bg-transparent border-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus rounded-r-lg"
          >
            {showPassword ? (
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                <line x1="1" y1="1" x2="23" y2="23" />
              </svg>
            ) : (
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="btn block"
      >
        {isPending ? (
          <>
            <svg
              className="animate-spin h-5 w-5 text-text-light"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <span>Logging in...</span>
          </>
        ) : (
          <span>Log in</span>
        )}
      </button>

      <p className="hint muted" style={{ marginTop: '20px', fontSize: '14px', textAlign: 'center' }}>
        Forgot your password? Contact the system developer to reset it.
      </p>
    </form>
  );
}
