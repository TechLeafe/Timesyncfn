/** First and last day the splash is allowed to appear (employee's local date, YYYY-MM-DD). */
const START = "2026-12-22";
const END = "2026-12-25";

const LOGIN_KEY = "christmas-2026:just-logged-in";
const seenKey = (employeeId: string) => `christmas-2026:seen:${employeeId}`;

function today(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Testing helper: open the dashboard with ?christmas=preview to force the splash. */
function isPreview(): boolean {
  return (
    new URLSearchParams(window.location.search).get("christmas") === "preview"
  );
}

/** Call once, right after the login API succeeds. */
export function armChristmasSplash(): void {
  try {
    sessionStorage.setItem(LOGIN_KEY, "1");
  } catch {
    /* storage blocked: the "never seen" check below still shows it */
  }
}

/**
 * True after every login, and also the first time an employee who was
 * already logged in opens the dashboard. A plain page refresh does not replay it.
 */
export function shouldShowChristmasSplash(employeeId: string): boolean {
  if (isPreview()) return true;
  const t = today();
  if (t < START || t > END) return false;
  try {
    return (
      sessionStorage.getItem(LOGIN_KEY) === "1" ||
      localStorage.getItem(seenKey(employeeId)) === null
    );
  } catch {
    return true;
  }
}

export function markChristmasSplashSeen(employeeId: string): void {
  try {
    sessionStorage.removeItem(LOGIN_KEY);
    localStorage.setItem(seenKey(employeeId), today());
  } catch {
    /* ignore */
  }
}
