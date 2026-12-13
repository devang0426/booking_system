import { type FormEvent, useState } from 'react';
import { Link } from 'react-router';

import { type RegisterInput, useRegister } from '../../api/auth';
import { ApiError } from '../../api/client';
import { useAuth } from '../../auth/useAuth';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { AuthLayout } from './AuthLayout';
import { FormAlert } from './FormAlert';
import { type FieldErrors, validateRegister } from './validation';

type RegisterErrors = FieldErrors<keyof RegisterInput>;

const FIELDS: (keyof RegisterInput)[] = ['name', 'email', 'password'];

// A taken email, or the server's field checks, belong under their fields, not above the form.
function serverFieldErrors(error: Error | null): RegisterErrors {
  if (!(error instanceof ApiError)) {
    return {};
  }
  if (error.code === 'EMAIL_TAKEN') {
    return { email: error.message };
  }

  const errors: RegisterErrors = {};
  for (const detail of error.details ?? []) {
    const field = FIELDS.find((name) => name === detail.field);
    if (field) {
      errors[field] = detail.message;
    }
  }
  return errors;
}

export function RegisterPage() {
  const auth = useAuth();
  const registerRequest = useRegister();
  const [values, setValues] = useState<RegisterInput>({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<RegisterErrors>({});

  const serverErrors = serverFieldErrors(registerRequest.error);
  const formError =
    registerRequest.error && Object.keys(serverErrors).length === 0
      ? registerRequest.error.message
      : undefined;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const found = validateRegister(values);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      return;
    }

    // AuthLayout sees the new user and moves on to the app.
    registerRequest.mutate(values, { onSuccess: auth.login });
  }

  return (
    <AuthLayout>
      <form noValidate onSubmit={handleSubmit} className="space-y-5">
        <h1 className="font-display text-3xl font-extrabold tracking-tight">Create an account</h1>
        {formError && <FormAlert message={formError} />}

        <Input
          label="Name"
          autoComplete="name"
          value={values.name}
          onChange={(event) => setValues({ ...values, name: event.target.value })}
          error={errors.name ?? serverErrors.name}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(event) => setValues({ ...values, email: event.target.value })}
          error={errors.email ?? serverErrors.email}
        />
        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters."
          value={values.password}
          onChange={(event) => setValues({ ...values, password: event.target.value })}
          error={errors.password ?? serverErrors.password}
        />

        <Button
          type="submit"
          className="w-full"
          loading={registerRequest.isPending}
          loadingText="Creating account…"
        >
          Create account
        </Button>
        <p className="text-center text-sm text-ink-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-ink underline underline-offset-4">
            Log in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
