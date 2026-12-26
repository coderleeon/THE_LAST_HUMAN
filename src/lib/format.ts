export function formatHumanId(humanNumber: number): string {
  return `#${String(humanNumber).padStart(4, "0")}`;
}

export function formatDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function formatDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function streakBadge(day: number): string {
  switch (day) {
    case 1:
      return "FIRST HEARTBEAT";
    case 2:
      return "SECOND WIND";
    case 3:
      return "STILL STANDING";
    case 4:
      return "UNBROKEN";
    case 5:
      return "FIVE ALIVE";
    case 6:
      return "ONE MORE DAY";
    case 7:
      return "SEVEN — SURVIVOR";
    default:
      return "STILL ALIVE";
  }
}

export const ACTION_ERROR_MESSAGES: Record<string, string> = {
  no_edition: "No edition is open right now.",
  registration_closed: "Registration for this edition is closed.",
  edition_completed: "This edition has already finished.",
  not_registered: "Join the edition first to get your Human ID.",
  eliminated:
    "You're eliminated from this edition — missed check-ins can't be undone.",
  already_survivor:
    "You already survived all seven days. You're a survivor!",
  no_round_open:
    "No round is open right now. Check back when the next day starts.",
  invalid_x:
    "X handles are 1–15 characters: letters, numbers and underscore only (the @ is optional).",
  not_authenticated: "Your session expired. Join again from the homepage.",
};

export function actionErrorMessage(code: string | undefined): string {
  return (code && ACTION_ERROR_MESSAGES[code]) || "That action isn't available right now.";
}
