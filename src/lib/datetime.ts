const formatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Dhaka",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
function parts(date: Date) {
  if (!Number.isFinite(date.getTime()))
    throw new Error("Enter a valid date and time.");
  const values = Object.fromEntries(
    formatter.formatToParts(date).map((part) => [part.type, part.value]),
  );
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
  };
}
export function bangladeshDateTimeInput(date: Date) {
  const value = parts(date),
    pad = (n: number) => String(n).padStart(2, "0");
  return (
    String(value.year).padStart(4, "0") +
    "-" +
    pad(value.month) +
    "-" +
    pad(value.day) +
    "T" +
    pad(value.hour) +
    ":" +
    pad(value.minute)
  );
}
/** Interpret a wall-clock form value in Bangladesh, never the browser's timezone. */
export function parseBangladeshDateTime(value: string): Date {
  const match = /^([1-9][0-9]{3})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match)
    throw new Error("Enter Bangladesh date and time as YYYY-MM-DD HH:mm.");
  const [year, month, day, hour, minute] = match.slice(1).map(Number);
  const target = Date.UTC(year, month - 1, day, hour, minute);
  const calendar = new Date(target);
  if (
    calendar.getUTCFullYear() !== year ||
    calendar.getUTCMonth() !== month - 1 ||
    calendar.getUTCDate() !== day ||
    calendar.getUTCHours() !== hour ||
    calendar.getUTCMinutes() !== minute
  )
    throw new Error("Enter a valid Bangladesh date and time.");
  let candidate = target - 6 * 3_600_000;
  for (let attempt = 0; attempt < 3; attempt++) {
    const local = parts(new Date(candidate));
    const wall = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
    );
    const correction = target - wall;
    candidate += correction;
    if (correction === 0) break;
  }
  const result = new Date(candidate);
  if (bangladeshDateTimeInput(result) !== value)
    throw new Error("That local time does not exist. Choose another time.");
  if (
    [-3_600_000, 3_600_000].some(
      (shift) => bangladeshDateTimeInput(new Date(candidate + shift)) === value,
    )
  )
    throw new Error("That local time is ambiguous. Choose another time.");
  return result;
}
