// Общие правила сеансов и схемы зала. Сами сеансы и залы лежат в базе
// (таблицы sessions и halls, см. supabase/migrations/002_sessions.sql).

export const VIP_EXTRA = 200; // доплата за последний (VIP) ряд, то же значение в create_order
export const TIME_ZONE = 'Asia/Bishkek';
const TZ_OFFSET = '+06:00'; // в Кыргызстане нет перехода на летнее время

export const seatLabel = (row: number, seat: number) => `R${row}-S${seat}`;

// Дата и время сеанса по Бишкеку, независимо от часового пояса браузера
const parts = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

export function localParts(iso: string) {
  const p = Object.fromEntries(parts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

export const toIso = (date: string, time: string) => new Date(`${date}T${time}:00${TZ_OFFSET}`).toISOString();

export const todayLocal = () => localParts(new Date().toISOString()).date;

export const seatPrice = (base: number, row: number, rows: number) => base + (row === rows ? VIP_EXTRA : 0);
