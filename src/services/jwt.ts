// Учебная реализация JWT (header.payload.signature в base64url).
// На настоящем бэкенде токен подписывает сервер секретным ключом.
import type { Role } from '../types';

export interface JwtPayload {
  sub: string;
  role: Role;
  name: string;
  email: string;
  exp: number; // секунды
}

const b64 = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
const unb64 = (s: string) => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

const SECRET = 'cinekg-demo-secret';

function sign(data: string) {
  // простой хеш вместо HMAC — только для демо
  let h = 0;
  const str = data + SECRET;
  for (let i = 0; i < str.length; i++) h = (Math.imul(31, h) + str.charCodeAt(i)) | 0;
  return b64(String(h));
}

export function createToken(payload: Omit<JwtPayload, 'exp'>, ttlHours = 24): string {
  const header = b64(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlHours * 3600 }));
  return `${header}.${body}.${sign(header + '.' + body)}`;
}

export function verifyToken(token: string | null): JwtPayload | null {
  if (!token) return null;
  const [header, body, signature] = token.split('.');
  if (!header || !body || sign(header + '.' + body) !== signature) return null;
  try {
    const payload = JSON.parse(unb64(body)) as JwtPayload;
    return payload.exp * 1000 > Date.now() ? payload : null;
  } catch {
    return null;
  }
}
