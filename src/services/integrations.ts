// Внешние интеграции: Telegram-уведомление и Cloudinary.
import type { Order } from '../types';

export async function notifyTelegram(order: Order) {
  if (import.meta.env.DEV) return; // серверная функция есть только на Vercel
  const tickets = order.items.filter((i) => i.kind === 'ticket').length;
  const text =
    `🎬 <b>Новый заказ #${order.id}</b>\n` +
    `👤 ${order.customer.name}, ${order.customer.phone}\n` +
    `🎟 Билетов: ${tickets}\n` +
    `💰 Сумма: ${order.total} сом (${order.payment === 'card' ? 'карта' : 'на кассе'})`;
  try {
    // серверная функция Vercel (api/telegram.ts); локально просто молча пропустится
    await fetch('/api/telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
  } catch {
    /* уведомление не критично для заказа */
  }
}

const CLOUD = import.meta.env.VITE_CLOUDINARY_CLOUD as string | undefined;
const PRESET = import.meta.env.VITE_CLOUDINARY_PRESET as string | undefined;
export const hasCloudinary = Boolean(CLOUD && PRESET);

export async function uploadImage(file: File): Promise<string> {
  if (!hasCloudinary) throw new Error('Cloudinary is not configured');
  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', PRESET!);
  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD}/image/upload`, { method: 'POST', body: form });
  if (!res.ok) throw new Error('Upload failed');
  const data = await res.json();
  return data.secure_url as string;
}
