// Простая валидация форм: возвращает ключ ошибки i18n или null
export const required = (v: string) => (v.trim() ? null : 'errors.required');
export const email = (v: string) => required(v) ?? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'errors.email');
export const min6 = (v: string) => required(v) ?? (v.length >= 6 ? null : 'errors.min6');
export const phone = (v: string) => required(v) ?? (/^\+?[\d\s()-]{9,18}$/.test(v) ? null : 'errors.phone');

// Алгоритм Луна — проверка номера карты
export const card = (v: string) => {
  const digits = v.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return 'errors.card';
  let sum = 0;
  for (let i = 0; i < digits.length; i++) {
    let d = Number(digits[digits.length - 1 - i]);
    if (i % 2 === 1) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
  }
  return sum % 10 === 0 ? null : 'errors.card';
};

export function validate<T extends Record<string, string>>(values: T, rules: Partial<Record<keyof T, (v: string) => string | null>>) {
  const errors: Partial<Record<keyof T, string>> = {};
  for (const k in rules) {
    const e = rules[k]!(values[k] ?? '');
    if (e) errors[k] = e;
  }
  return errors;
}
