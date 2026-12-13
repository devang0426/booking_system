import { ShieldCheck, Ticket } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router';

import { type DemoRole, type LoginInput, useDemoLogin, useLogin } from '../../api/auth';
import { useAuth } from '../../auth/useAuth';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AuthLayout } from './AuthLayout';
import { FormAlert } from './FormAlert';
import { type FieldErrors, validateLogin } from './validation';

export function LoginPage() {
  const auth = useAuth();
  const { sessionExpired, clearSessionExpired } = auth;
  const loginRequest = useLogin();
  const demoRequest = useDemoLogin();
  // Kept for this visit only, then cleared, so coming back to /login doesn't repeat it.
  const [showExpired] = useState(sessionExpired);
  const [values, setValues] = useState<LoginInput>({ email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<keyof LoginInput>>({});
  const [defaultRedirect, setDefaultRedirect] = useState('/');

  useEffect(() => {
    if (sessionExpired) {
      clearSessionExpired();
    }
  }, [sessionExpired, clearSessionExpired]);

  const activeError = loginRequest.error ?? demoRequest.error;
  const isBusy = loginRequest.isPending || demoRequest.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    demoRequest.reset();
    setDefaultRedirect('/');
    const found = validateLogin(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    // AuthLayout sees the new user and moves on to the app.
    loginRequest.mutate(values, { onSuccess: auth.login });
  }

  function handleDemoLogin(role: DemoRole) {
    setErrors({});
    loginRequest.reset();
    setDefaultRedirect(role === 'admin' ? '/admin/events' : '/');
    demoRequest.mutate(role, { onSuccess: auth.login });
  }

  return (
    <AuthLayout defaultRedirect={defaultRedirect}>
      <div className="space-y-6">
        <div className="space-y-4">
          <h1 className="font-display text-3xl font-extrabold tracking-tight">Log in</h1>
          {showExpired && !activeError && (
            <p role="status" className="rounded-md bg-warning-soft px-4 py-3 text-sm text-ink">
              Your session expired. Log in again.
            </p>
          )}
          {activeError && <FormAlert message={activeError.message} />}
        </div>

        <section
          aria-label="Reviewer quick sign-in"
          className="space-y-3 rounded-lg border-2 border-dashed border-line bg-paper p-4"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-semibold tracking-[0.14em] text-ink-muted uppercase">
              Reviewer quick sign-in
            </p>
            <p className="text-sm text-ink-muted">One-click demo access — no password needed.</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Button
              variant="secondary"
              disabled={isBusy}
              loading={demoRequest.isPending && demoRequest.variables === 'admin'}
              loadingText="Signing in…"
              onClick={() => handleDemoLogin('admin')}
            >
              <ShieldCheck className="h-4 w-4 text-coral-ink" aria-hidden />
              Demo Admin
            </Button>
            <Button
              variant="secondary"
              disabled={isBusy}
              loading={demoRequest.isPending && demoRequest.variables === 'user'}
              loadingText="Signing in…"
              onClick={() => handleDemoLogin('user')}
            >
              <Ticket className="h-4 w-4 text-coral-ink" aria-hidden />
              Demo User
            </Button>
          </div>
          <p className="font-mono text-xs text-ink-faint">
            Admin opens event management · User opens events &amp; booking
          </p>
        </section>

        <div className="flex items-center gap-3 text-xs font-semibold tracking-[0.14em] text-ink-faint uppercase">
          <span className="h-px flex-1 bg-line" aria-hidden />
          <span>Or with email</span>
          <span className="h-px flex-1 bg-line" aria-hidden />
        </div>

        <form noValidate onSubmit={handleSubmit} className="space-y-5">
          <Input
            label="Email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={(event) => setValues({ ...values, email: event.target.value })}
            error={errors.email}
          />
          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={(event) => setValues({ ...values, password: event.target.value })}
            error={errors.password}
          />

          <Button
            type="submit"
            className="w-full"
            disabled={isBusy}
            loading={loginRequest.isPending}
            loadingText="Logging in…"
          >
            Log in
          </Button>
          <p className="text-center text-sm text-ink-muted">
            New here?{' '}
            <Link to="/register" className="font-semibold text-ink underline underline-offset-4">
              Create an account
            </Link>
          </p>
        </form>
      </div>
    </AuthLayout>
  );
}
