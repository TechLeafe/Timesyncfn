const START = "2026-12-29";
const END = "2027-01-01";

const LOGIN_KEY = "new-year-2027:just-logged-in";
const seenKey = (employeeId: string) => `new-year-2027:seen:${employeeId}`;

function today(): string {
  const date = new Date();
  const part = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${part(date.getMonth() + 1)}-${part(date.getDate())}`;
}

export function armNewYearVideo(): void {
  try {
    sessionStorage.setItem(LOGIN_KEY, "1");
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
}

export function shouldShowNewYearVideo(employeeId: string): boolean {
  const currentDate = today();
  if (currentDate < START || currentDate > END) return false;

  try {
    return (
      sessionStorage.getItem(LOGIN_KEY) === "1" ||
      localStorage.getItem(seenKey(employeeId)) === null
    );
  } catch {
    return true;
  }
}

export function markNewYearVideoSeen(employeeId: string): void {
  try {
    sessionStorage.removeItem(LOGIN_KEY);
    localStorage.setItem(seenKey(employeeId), today());
  } catch {
    // Storage can be unavailable in restricted browser contexts.
  }
}
