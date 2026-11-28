const internalOrigin = "https://internal.invalid";
const controlCharacters = /[\u0000-\u0020\u007f\\]/;

/** External destinations must be explicitly allowed by the calling schema. */
export function isSafeLink(
  input: string,
  allowedExternalHosts: readonly string[] = [],
): boolean {
  if (input.length === 0 || input.length > 2_048 || input !== input.trim()) {
    return false;
  }
  let decoded = input;
  try {
    for (let depth = 0; depth < 3; depth += 1) {
      if (controlCharacters.test(decoded)) return false;
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    }
  } catch {
    return false;
  }
  if (controlCharacters.test(decoded) || decoded.startsWith("//")) return false;
  if (input.startsWith("#")) return /^#[a-zA-Z][\w-]*$/.test(input);
  try {
    const url = new URL(input, internalOrigin);
    if (url.username || url.password) return false;
    if (input.startsWith("/")) return url.origin === internalOrigin;
    return (
      url.protocol === "https:" &&
      url.port === "" &&
      allowedExternalHosts.some((host) => host.toLowerCase() === url.hostname)
    );
  } catch {
    return false;
  }
}
