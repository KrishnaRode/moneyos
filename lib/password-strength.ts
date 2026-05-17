// Password strength validator. No external deps.
// Strategy:
//   - Hard rules: min length, must not be in common-passwords blocklist,
//     must not contain the user's name/email, must mix character classes
//     OR be long enough that length alone gives sufficient entropy.
//   - Score: rough entropy estimate (bits) → 0-100 strength score.
//   - Live feedback for UI.

const COMMON_PASSWORDS = new Set([
  "password", "password1", "password123", "passw0rd", "passw0rd!",
  "12345678", "123456789", "1234567890", "qwerty", "qwerty123", "qwertyuiop",
  "letmein", "welcome", "welcome1", "admin", "admin123", "root", "guest",
  "iloveyou", "monkey", "dragon", "master", "abc123", "abcd1234",
  "trustno1", "sunshine", "princess", "football", "baseball", "superman",
  "batman", "shadow", "hello", "hello123", "freedom", "whatever",
  "money", "money123", "money1234", "moneyos", "moneyos123", "moneyos!",
  "asdf1234", "qazwsx", "zaq12wsx",
]);

const KEYBOARD_PATTERNS = [
  "qwertyuiop", "asdfghjkl", "zxcvbnm",
  "1234567890", "qazwsx", "edcrfv", "qweasd",
  "abcdefghij", "abcdefg",
];

export interface PasswordCheck {
  ok: boolean;
  score: number;          // 0-100
  band: "very-weak" | "weak" | "fair" | "strong" | "very-strong";
  bits: number;           // Estimated entropy in bits
  rules: {
    minLength: boolean;
    hasLower: boolean;
    hasUpper: boolean;
    hasDigit: boolean;
    hasSymbol: boolean;
    classesOk: boolean;       // ≥3 of 4 classes, OR length ≥ 16
    notCommon: boolean;
    notUserish: boolean;      // does not contain name/email
    notKeyboardRun: boolean;
    notRepeated: boolean;     // not just "aaaaaaa" or "ababab"
  };
  errors: string[];        // Hard-blocker messages
  hints: string[];         // Improvement suggestions
}

const MIN_LENGTH = 12;

function charsetSize(pwd: string): number {
  let n = 0;
  if (/[a-z]/.test(pwd)) n += 26;
  if (/[A-Z]/.test(pwd)) n += 26;
  if (/[0-9]/.test(pwd)) n += 10;
  if (/[^A-Za-z0-9]/.test(pwd)) n += 33;
  return n || 1;
}

function entropyBits(pwd: string): number {
  // Penalize repetition and keyboard runs.
  let effective = pwd.length;
  // Repeated 3+ chars: aaaa → roughly half value
  const repeated = pwd.match(/(.)\1{2,}/g);
  if (repeated) effective -= repeated.reduce((s, r) => s + Math.max(0, r.length - 2), 0);
  // Keyboard run >=4
  for (const pat of KEYBOARD_PATTERNS) {
    for (let i = 0; i + 4 <= pat.length; i++) {
      const slice = pat.slice(i, i + 4);
      if (pwd.toLowerCase().includes(slice)) effective -= 2;
    }
  }
  effective = Math.max(1, effective);
  const cs = charsetSize(pwd);
  return effective * Math.log2(cs);
}

function looksLikeUser(pwd: string, name?: string): boolean {
  if (!name) return false;
  const lower = pwd.toLowerCase();
  const tokens = name.toLowerCase().split(/[\s._@-]+/).filter((t) => t.length >= 3);
  return tokens.some((t) => lower.includes(t));
}

function isRepeatedPattern(pwd: string): boolean {
  if (pwd.length < 6) return false;
  // All same char: aaaaaaa
  if (/^(.)\1+$/.test(pwd)) return true;
  // Repeating 2-3 char block: ababab, abcabc
  for (let blen = 1; blen <= 3; blen++) {
    if (pwd.length % blen !== 0) continue;
    const block = pwd.slice(0, blen);
    if (block.repeat(pwd.length / blen) === pwd) return true;
  }
  return false;
}

function hasKeyboardRun(pwd: string): boolean {
  const lower = pwd.toLowerCase();
  for (const pat of KEYBOARD_PATTERNS) {
    for (let i = 0; i + 5 <= pat.length; i++) {
      const slice = pat.slice(i, i + 5);
      if (lower.includes(slice)) return true;
    }
  }
  return false;
}

export function checkPassword(pwd: string, opts: { name?: string } = {}): PasswordCheck {
  const errors: string[] = [];
  const hints: string[] = [];

  const rules = {
    minLength: pwd.length >= MIN_LENGTH,
    hasLower: /[a-z]/.test(pwd),
    hasUpper: /[A-Z]/.test(pwd),
    hasDigit: /[0-9]/.test(pwd),
    hasSymbol: /[^A-Za-z0-9]/.test(pwd),
    classesOk: false,
    notCommon: !COMMON_PASSWORDS.has(pwd.toLowerCase()),
    notUserish: !looksLikeUser(pwd, opts.name),
    notKeyboardRun: !hasKeyboardRun(pwd),
    notRepeated: !isRepeatedPattern(pwd),
  };
  const classes = [rules.hasLower, rules.hasUpper, rules.hasDigit, rules.hasSymbol].filter(Boolean).length;
  rules.classesOk = classes >= 3 || pwd.length >= 16;

  if (!rules.minLength) errors.push(`At least ${MIN_LENGTH} characters`);
  if (!rules.classesOk) errors.push("Mix at least 3 of: lowercase, uppercase, digits, symbols (or use 16+ characters)");
  if (!rules.notCommon) errors.push("This is a commonly leaked password — pick something unique");
  if (!rules.notUserish) errors.push("Don't include your name in the password");
  if (!rules.notKeyboardRun) errors.push("Avoid keyboard patterns like 'qwerty' or '12345'");
  if (!rules.notRepeated) errors.push("Avoid repeated patterns like 'abcabc' or 'aaaa'");

  if (!rules.hasUpper && pwd.length < 16) hints.push("Add an uppercase letter");
  if (!rules.hasDigit && pwd.length < 16) hints.push("Add a digit");
  if (!rules.hasSymbol && pwd.length < 16) hints.push("Add a symbol like ! # $ @");
  if (pwd.length < 16) hints.push("Longer is stronger — 4 random words is great");

  const bits = entropyBits(pwd);
  // Map bits → 0..100. ~28 bits = weak, ~60 bits = strong, 80+ = very strong.
  let score = 0;
  if (bits >= 80) score = 100;
  else if (bits >= 60) score = 80;
  else if (bits >= 45) score = 60;
  else if (bits >= 30) score = 40;
  else if (bits >= 18) score = 20;
  else score = Math.max(5, Math.round(bits * 1.2));

  // Cap score by hard-rule violations
  if (errors.length > 0) score = Math.min(score, 35);

  let band: PasswordCheck["band"];
  if (score >= 85) band = "very-strong";
  else if (score >= 65) band = "strong";
  else if (score >= 45) band = "fair";
  else if (score >= 25) band = "weak";
  else band = "very-weak";

  const ok = errors.length === 0 && score >= 45;

  return { ok, score, band, bits, rules, errors, hints };
}

export const PASSWORD_RULES_DESC = [
  `At least ${MIN_LENGTH} characters`,
  "Mix at least 3 of: lowercase, uppercase, digits, symbols (or 16+ characters)",
  "Not a commonly leaked password",
  "No keyboard patterns or repeated blocks",
];
