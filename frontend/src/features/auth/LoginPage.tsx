import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router';

import { type LoginInput, useLogin } from '../../api/auth';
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
  // Kept for this visit only, then cleared, so coming back to /login doesn't repeat it.
  const [showExpired] = useState(sessionExpired);
  const [values, setValues] = useState<LoginInput>({ email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<keyof LoginInput>>({});

  useEffect(() => {
    if (sessionExpired) {
      clearSessionExpired();
    }
  }, [sessionExpired, clearSessionExpired]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateLogin(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    // AuthLayout sees the new user and moves on to the app.
    loginRequest.mutate(values, { onSuccess: auth.login });
  }

  return (
    <AuthLayout>
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Log in</h1>
        {showExpired && !loginRequest.error && (
          <p role="status" className="rounded-md bg-warning-soft px-4 py-3 text-sm text-ink">
            Your session expired. Log in again.
          </p>
        )}
        {loginRequest.error && <FormAlert message={loginRequest.error.message} />}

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
    </AuthLayout>
  );
}
