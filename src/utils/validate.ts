// Простая валидация форм: возвращает ключ ошибки i18n или null
export const required = (v: string) => (v.trim() ? null : 'errors.required');
export const email = (v: string) => required(v) ?? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? null : 'errors.email');
export const min6 = (v: string) => required(v) ?? (v.length >= 6 ? null : 'errors.min6');
// Телефон Кыргызстана: +996 и 9 цифр (мобильные 5xx, 7xx, 9xx, 2xx; городские 3xx)
export const KG_PREFIX = '+996 ';
// «0555 123 456» и «+996 555 123 456» дают одинаковые 9 цифр
export const phoneDigits = (v: string) => v.replace(/\D/g, '').replace(/^996/, '').replace(/^0(?=\d{9}$)/, '');
export const phone = (v: string) => {
  const d = phoneDigits(v);
  if (!d) return 'errors.required';
  if (d.length !== 9) return 'errors.phoneLength';
  return /^[2-9]/.test(d) ? null : 'errors.phone';
};
// Маска ввода: «+996 555 123 456»
export const formatPhone = (v: string) => {
  const d = phoneDigits(v).slice(0, 9);
  return (KG_PREFIX + [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9)].filter(Boolean).join(' ')).trimEnd();
};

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
