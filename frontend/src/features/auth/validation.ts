export type LoginInput = { email: string; password: string };
export type RegisterInput = LoginInput & { name: string };

/** One message per field that needs fixing. An empty object means the form can be sent. */
export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

// Mirrors the server's register rule. Login only needs a password; a wrong one is a 401.
const MIN_PASSWORD_LENGTH = 8;

// A light check for typos. The server's check is the one that counts.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailError(email: string): string | undefined {
  const trimmed = email.trim();
  if (trimmed === '') {
    return 'Enter your email.';
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return 'Enter an email like name@example.com.';
  }
  return undefined;
}

// Leaves out fields that passed, so `{}` means no errors.
function onlyErrors<Field extends string>(
  checks: Record<Field, string | undefined>,
): FieldErrors<Field> {
  const errors: FieldErrors<Field> = {};
  for (const field of Object.keys(checks) as Field[]) {
    if (checks[field]) {
      errors[field] = checks[field];
    }
  }
  return errors;
}

export function validateLogin({ email, password }: LoginInput): FieldErrors<keyof LoginInput> {
  return onlyErrors({
    email: emailError(email),
    password: password === '' ? 'Enter your password.' : undefined,
  });
}

export function validateRegister({
  name,
  email,
  password,
}: RegisterInput): FieldErrors<keyof RegisterInput> {
  return onlyErrors({
    name: name.trim() === '' ? 'Enter your name.' : undefined,
    email: emailError(email),
    password: password.length < MIN_PASSWORD_LENGTH ? 'Use at least 8 characters' : undefined,
  });
}
