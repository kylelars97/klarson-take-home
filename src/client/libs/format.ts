const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

const monthFormatter = new Intl.DateTimeFormat(undefined, {
  month: "long",
  year: "numeric",
});

const weekdayFormatter = new Intl.DateTimeFormat(undefined, { weekday: "short" });

const dayLabelFormatter = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric",
});

const dayNumberFormatter = new Intl.DateTimeFormat(undefined, { day: "numeric" });

function toDate(value: string | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "Not recorded";
  const date = toDate(value);
  return date ? dateTimeFormatter.format(date) : "Not recorded";
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return "Not recorded";
  const date = toDate(value);
  return date ? dateFormatter.format(date) : "Not recorded";
}

export function formatTime(value: string): string {
  const date = toDate(value);
  return date ? timeFormatter.format(date) : "";
}

export function formatScheduleRange(start: string | null, end: string | null): string {
  if (!start || !end) return "Not scheduled";
  return `${formatDateTime(start)} – ${formatDateTime(end)}`;
}

export function formatMonthLabel(date: Date): string {
  return monthFormatter.format(date);
}

export function formatWeekday(date: Date): string {
  return weekdayFormatter.format(date);
}

export function formatDayLabel(date: Date): string {
  return dayLabelFormatter.format(date);
}

export function formatDayNumber(date: Date): string {
  return dayNumberFormatter.format(date);
}

export function toDateTimeLocalValue(value: string | null | undefined): string {
  if (!value) return "";
  const date = toDate(value);
  if (!date) return "";
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${
    pad(date.getHours())
  }:${pad(date.getMinutes())}`;
}

export function fromDateTimeLocalValue(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

export function toDateKey(date: Date): string {
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function addMonths(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export function startOfGrid(date: Date): Date {
  const first = startOfMonth(date);
  const offset = first.getDay();
  return new Date(first.getFullYear(), first.getMonth(), first.getDate() - offset);
}

export function buildMonthGrid(date: Date): Date[] {
  const start = startOfGrid(date);
  return Array.from(
    { length: 42 },
    (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index),
  );
}

export function isSameMonth(left: Date, right: Date): boolean {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth();
}

export function dayBounds(date: Date): { start: Date; end: Date } {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
  return { start, end };
}

export function formatJson(value: unknown): string {
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return "No details";
  }
}
