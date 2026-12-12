const COMMON = new Set([
  'password1234',
  'password12345',
  'qwerty123456',
  '123456789012',
  'admin1234567',
  'letmein12345',
  'welcome12345',
  'scalric12345',
]);

/** Returns what is wrong with a new password, or null when it is acceptable. */
export function passwordProblem(password: string, email: string): string | null {
  if (password.length < 12) return 'Use at least 12 characters.';
  if (password.length > 200) return 'Use at most 200 characters.';
  if (COMMON.has(password.toLowerCase())) return 'This password is too common.';
  const local = email.split('@')[0]?.toLowerCase() ?? '';
  if (local.length >= 4 && password.toLowerCase().includes(local)) {
    return 'Do not include your email name in your password.';
  }
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  if (classes < 3 && password.length < 16) {
    return 'Mix upper and lower case letters, numbers or symbols, or make it 16 characters or longer.';
  }
  return null;
}
