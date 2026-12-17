import type { TFunction } from 'i18next';

const locale = (lang: string) => (lang === 'en' ? 'en-US' : lang === 'ky' ? 'ky-KG' : 'ru-RU');

export const money = (n: number, t: TFunction) => `${n.toLocaleString('ru-RU')} ${t('common.som')}`;

export const formatDate = (iso: string, lang: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) =>
  new Date(iso).toLocaleDateString(locale(lang), opts);

export const formatDateTime = (iso: string, lang: string) =>
  new Date(iso).toLocaleString(locale(lang), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function dayLabel(date: string, lang: string, t: TFunction) {
  const today = new Date();
  const d = new Date(date + 'T00:00:00');
  const diff = Math.round((d.getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) / 86400000);
  if (diff === 0) return t('movie.today');
  if (diff === 1) return t('movie.tomorrow');
  return d.toLocaleDateString(locale(lang), { weekday: 'short', day: 'numeric', month: 'short' });
}

export const seatParts = (seat: string) => {
  const [r, s] = seat.replace('R', '').split('-S');
  return { row: Number(r), seat: Number(s) };
};

export const seatText = (seat: string, t: TFunction) => t('booking.seat', seatParts(seat));

// Код ошибки из RTK Query / thunk → человеческий текст
export function errText(err: unknown, t: TFunction): string {
  const code =
    typeof err === 'string' ? err : (err as { code?: string })?.code ?? (err as Error)?.message ?? 'unknown';
  const key = `errors.${code}`;
  const res = t(key);
  return res === key ? t('errors.unknown') : res;
}
