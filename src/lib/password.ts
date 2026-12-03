export function validatePasswordStrength(pw: string): { valid: boolean; score: number; errors: string[] } {
  const errors: string[] = [];
  if (pw.length < 12) errors.push("At least 12 characters");
  if (!/[a-z]/.test(pw)) errors.push("A lowercase letter");
  if (!/[A-Z]/.test(pw)) errors.push("An uppercase letter");
  if (!/[0-9]/.test(pw)) errors.push("A number");
  if (!/[^A-Za-z0-9]/.test(pw)) errors.push("A special character");
  const common = ["password", "123456", "qwerty", "letmein", "admin", "welcome", "iloveyou", "aegisnet"];
  if (common.some((c) => pw.toLowerCase().includes(c))) errors.push("Avoid common words");
  let score = 0;
  if (pw.length >= 12) score++;
  if (pw.length >= 16) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const valid = errors.length === 0;
  return { valid, score: Math.min(4, score), errors };
}
