export const SESSION_SECRET = new TextEncoder().encode(
  process.env.SESSION_SECRET || "dev-session-secret-change-me-in-prod-please-32chars",
);
