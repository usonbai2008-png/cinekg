// Vercel Serverless Function: POST /api/telegram
// Отправляет уведомление о новом заказе в Telegram.
// Токен бота хранится только на сервере (Vercel env), поэтому в браузер не утекает.

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return res.status(200).json({ skipped: true });

  const { text } = req.body ?? {};
  if (typeof text !== 'string' || text.length > 4000) {
    return res.status(400).json({ error: 'Bad request' });
  }

  const tg = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' }),
  });

  return res.status(tg.ok ? 200 : 502).json({ ok: tg.ok });
}
