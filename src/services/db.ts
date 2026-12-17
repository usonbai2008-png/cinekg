// Мини "база данных" на localStorage.
// Работает как настоящий REST-бэкенд (асинхронно, с задержкой),
// поэтому его легко заменить на Firebase / MockAPI / свой Express, не трогая компоненты.

const PREFIX = 'cinekg:';

export function read<T>(table: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + table);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function write<T>(table: string, value: T) {
  localStorage.setItem(PREFIX + table, JSON.stringify(value));
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

export const wait = (ms = 350) => new Promise((r) => setTimeout(r, ms));

export class ApiError extends Error {
  constructor(public code: string) {
    super(code);
  }
}

export const isDbKey = (key: string | null, table: string) => key === PREFIX + table;
