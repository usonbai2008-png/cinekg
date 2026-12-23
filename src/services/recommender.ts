// Логика чат-бота «Киногид»: понимает запрос на русском, кыргызском и английском
// по ключевым словам и подбирает фильмы из каталога + ближайшие сеансы из базы.
// Работает без платных ключей и внешнего ИИ.
import { fetchMovies } from '../api/tmdb';
import { getNextSessions, getSessionsUntil } from './backend';
import { toIso, todayLocal } from './sessions';
import type { Movie, Session } from '../types';

export type Mood = 'comedy' | 'horror' | 'family' | 'scifi' | 'date' | 'action' | 'adventure' | 'fantasy' | 'drama';

export type Intent =
  | { kind: 'mood'; mood: Mood; today: boolean }
  | { kind: 'today' }
  | { kind: 'online' }
  | { kind: 'top' }
  | { kind: 'random' }
  | { kind: 'more' }
  | { kind: 'greet' }
  | { kind: 'help' }
  | { kind: 'thanks' }
  | { kind: 'unknown' };

// Жанры TMDB (в демо-данных те же id; 10749 «мелодрама» есть только в TMDB)
const MOOD_GENRES: Record<Mood, number[]> = {
  comedy: [35],
  horror: [27, 53],
  family: [10751], // только «семейный»: мультфильмы (16) бывают и для взрослых
  scifi: [878],
  date: [10749, 35, 18],
  action: [28],
  adventure: [12],
  fantasy: [14],
  drama: [18],
};

const MOOD_WORDS: [Mood, RegExp][] = [
  ['comedy', /смеш|весел|весёл|комед|поржать|посмеят|ржач|юмор|funny|comed|laugh|humou?r|күлкү|күлүү|куудул|тамаша/],
  ['horror', /страш|ужас|жут|нерв|напряж|триллер|мистик|horror|scar|thrill|creep|коркунуч|коркут|үрөй/],
  ['family', /(^|[^а-яё])дет(?!ектив)|ребен|ребён|семь|семей|мульт|kid|child|family|cartoon|anim|бала|балдар|үй-бүлө|үй бүлө/],
  ['scifi', /фантаст|космос|будущ|робот|инопланет|sci|space|future|alien|robot|келечек|космос/],
  ['date', /свидан|романт|любов|девушк|парн|вдвоем|вдвоём|date|roman|love|couple|сүйүү|жолугуш|кыз менен|жигит/],
  ['action', /экшн|боевик|драк(?!он)|погон|стрел|взрыв|action|fight|chase|мушташ|аракет/],
  ['adventure', /приключ|путешеств|adventure|journey|travel|укмуштуу|саякат/],
  ['fantasy', /фэнтези|фентези|маги|волшеб|дракон|сказк|fantasy|magic|dragon|сыйкыр|жомок/],
  ['drama', /драм|подума|груст|трогат|жизнен|серьезн|серьёзн|drama|sad|deep|serious|ой жүгүрт|кайгы|драма/],
];

const TODAY = /сегодня|вечер|сейчас|ближайш|today|tonight|right now|бүгүн|кечинде|азыр/;
const ONLINE = /дома|домой|онлайн|диван|online|at home|stream|үйдө|онлайн/;
const TOP = /лучш|топ|рейтинг|популяр|хит|best|top|rating|popular|мыкты|эң жакшы|популярдуу/;
const RANDOM = /случайн|удиви|любой|не знаю|что угодно|рандом|random|surprise|anything|don.?t know|кокус|таң калтыр|билбейм|баары бир/;
const MORE = /^(ещ[её]|друг|больше|more|another|else|дагы|башка)|ещ[её] вариант|other option|дагы бир/;
const THANKS = /спасиб|благодар|thank|рахмат|ыракмат/;
const GREET = /привет|здравств|добрый|салам|hello|^hi\b|^hey|саламатсызбы|кандайсыз/;
const HELP = /помо|что ты умеешь|что умеешь|как работ|help|what can you|жардам|эмне кыла/;

export function detectIntent(raw: string): Intent {
  const text = raw.toLowerCase().trim();
  const mood = MOOD_WORDS.find(([, re]) => re.test(text))?.[0];
  const today = TODAY.test(text);
  if (mood) return { kind: 'mood', mood, today };
  if (MORE.test(text)) return { kind: 'more' };
  if (ONLINE.test(text)) return { kind: 'online' };
  if (today) return { kind: 'today' };
  if (TOP.test(text)) return { kind: 'top' };
  if (RANDOM.test(text)) return { kind: 'random' };
  if (THANKS.test(text)) return { kind: 'thanks' };
  if (HELP.test(text)) return { kind: 'help' };
  if (GREET.test(text)) return { kind: 'greet' };
  return { kind: 'unknown' };
}

export interface SessionRef {
  id: string;
  date: string;
  time: string;
  hall: number;
}

export interface Suggestion {
  id: number;
  title: string;
  poster: string;
  rating: number | null;
  next: SessionRef | null; // ближайший сеанс
  times: SessionRef[]; // сеансы на сегодня (для запроса «что идёт сегодня»)
}

export interface BotReply {
  textKey: string; // ключ перевода bot.*
  params?: Record<string, string | number>;
  movies: Suggestion[];
  online?: boolean; // карточки ведут к онлайн-просмотру
}

const PER_REPLY = 3;
const ref = (s: Session): SessionRef => ({ id: s.id, date: s.date, time: s.time, hall: s.hall });
const endOfToday = () => toIso(todayLocal(), '23:59');

async function withSessions(movies: Movie[]): Promise<Suggestion[]> {
  const next = await getNextSessions(movies.map((m) => m.id));
  return movies.map((m) => ({
    id: m.id,
    title: m.title,
    poster: m.poster,
    rating: m.rating || null,
    next: next[m.id] ? ref(next[m.id]) : null,
    times: [],
  }));
}

async function moviesByGenres(genres: number[], lang: string): Promise<Movie[]> {
  const seen = new Set<number>();
  const out: Movie[] = [];
  for (const genre of genres) {
    const page = await fetchMovies({ page: 1, genre, sort: 'popularity' }, lang);
    for (const m of page.results) if (!seen.has(m.id)) (seen.add(m.id), out.push(m));
  }
  return out;
}

// Фильмы с сеансами — выше, затем по рейтингу
const rank = (list: Suggestion[]) =>
  [...list].sort((a, b) => Number(Boolean(b.next)) - Number(Boolean(a.next)) || (b.rating ?? 0) - (a.rating ?? 0));

export async function recommend(intent: Intent, lang: string, exclude: number[]): Promise<BotReply> {
  const fresh = (list: Suggestion[]) => list.filter((s) => !exclude.includes(s.id));

  switch (intent.kind) {
    case 'mood': {
      let list = fresh(rank(await withSessions(await moviesByGenres(MOOD_GENRES[intent.mood], lang))));
      if (intent.today) {
        const today = todayLocal();
        const tonight = list.filter((s) => s.next?.date === today);
        if (tonight.length) return { textKey: `bot.r.${intent.mood}`, movies: tonight.slice(0, PER_REPLY) };
        return { textKey: 'bot.noToday', movies: list.slice(0, PER_REPLY) };
      }
      list = list.slice(0, PER_REPLY);
      return { textKey: list.length ? `bot.r.${intent.mood}` : 'bot.noMore', movies: list };
    }

    case 'today': {
      const sessions = await getSessionsUntil(endOfToday());
      const byMovie = new Map<number, Suggestion>();
      for (const s of sessions) {
        if (exclude.includes(s.movieId)) continue;
        const item = byMovie.get(s.movieId) ?? { id: s.movieId, title: s.movieTitle, poster: s.poster, rating: null, next: ref(s), times: [] };
        if (item.times.length < 4) item.times.push(ref(s));
        byMovie.set(s.movieId, item);
      }
      const list = [...byMovie.values()].slice(0, PER_REPLY);
      return { textKey: list.length ? 'bot.today' : exclude.length ? 'bot.noMore' : 'bot.nothingToday', movies: list };
    }

    case 'online': {
      const page = await fetchMovies({ page: 1, sort: 'rating' }, lang);
      const list = fresh(await withSessions(page.results)).slice(0, PER_REPLY);
      return { textKey: list.length ? 'bot.online' : 'bot.noMore', movies: list, online: true };
    }

    case 'top': {
      const page = await fetchMovies({ page: 1, sort: 'rating' }, lang);
      const list = fresh(rank(await withSessions(page.results))).slice(0, PER_REPLY);
      return { textKey: list.length ? 'bot.top' : 'bot.noMore', movies: list };
    }

    case 'random': {
      const page = await fetchMovies({ page: 1, sort: 'popularity' }, lang);
      const pool = page.results.filter((m) => !exclude.includes(m.id));
      if (!pool.length) return { textKey: 'bot.noMore', movies: [] };
      const pick = pool[Math.floor(Math.random() * pool.length)];
      return { textKey: 'bot.random', movies: await withSessions([pick]) };
    }

    case 'thanks':
      return { textKey: 'bot.thanks', movies: [] };
    case 'help':
      return { textKey: 'bot.help', movies: [] };
    case 'greet':
      return { textKey: 'bot.hello', movies: [] };
    default:
      return { textKey: 'bot.unknown', movies: [] };
  }
}
