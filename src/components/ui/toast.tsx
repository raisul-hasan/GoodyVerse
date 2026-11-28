export function Toast({
  message,
  error = false,
}: {
  message: string;
  error?: boolean;
}) {
  return (
    <div
      className="toast"
      data-tone={error ? "error" : undefined}
      role={error ? "alert" : "status"}
    >
      {message}
    </div>
  );
}
