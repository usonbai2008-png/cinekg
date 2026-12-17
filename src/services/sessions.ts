// Расписание сеансов генерируется детерминированно по id фильма:
// одинаковое у всех пользователей, без отдельной таблицы.
import type { Session } from '../types';

const TIMES = ['10:30', '13:15', '16:00', '18:45', '21:30'];
export const ROWS = 8;
export const SEATS_PER_ROW = 12;
export const VIP_ROW = ROWS; // последний ряд — VIP
export const VIP_EXTRA = 200;

export function getSessions(movieId: number, days = 4): Session[] {
  const out: Session[] = [];
  const today = new Date();
  for (let d = 0; d < days; d++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() + d);
    const date = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    TIMES.forEach((time, i) => {
      if ((movieId + i + d) % 4 === 0) return; // не каждый слот
      const [h] = time.split(':').map(Number);
      const started = d === 0 && h <= today.getHours();
      if (started) return;
      out.push({
        id: `${movieId}_${date}_${time}`,
        movieId,
        date,
        time,
        hall: 1 + ((movieId + i) % 3),
        price: h >= 18 ? 400 : h < 12 ? 250 : 330,
      });
    });
  }
  return out;
}

export function parseSessionId(id: string): Session | null {
  const [mid, date, time] = id.split('_');
  const movieId = Number(mid);
  if (!movieId || !date || !time) return null;
  const [h] = time.split(':').map(Number);
  const i = TIMES.indexOf(time);
  return { id, movieId, date, time, hall: 1 + ((movieId + Math.max(i, 0)) % 3), price: h >= 18 ? 400 : h < 12 ? 250 : 330 };
}

export const seatLabel = (row: number, seat: number) => `R${row}-S${seat}`;
