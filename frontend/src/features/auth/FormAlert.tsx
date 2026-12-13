/** A server error that isn't about one field, shown above the form. */
export function FormAlert({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-md bg-danger-soft px-4 py-3 text-sm text-danger">
      {message}
    </p>
  );
}
