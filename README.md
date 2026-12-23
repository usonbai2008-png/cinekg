# 🎬 CineKG — онлайн-кинотеатр

Финальный проект: сайт кинотеатра с **онлайн-просмотром фильмов**, покупкой билетов в зал с бронированием мест в реальном времени, кинобаром, корзиной, оплатой, электронными билетами (QR) и админ-панелью. Данные хранятся в базе **Supabase (PostgreSQL)**.

**Стек:** React 19 · TypeScript · Vite · Redux Toolkit + RTK Query · React Router 7 · Supabase (PostgreSQL, Auth, Realtime) · i18next (KG/RU/EN) · Framer Motion · Recharts · TMDB API

---

## 🚀 Запуск

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # продакшн-сборка
```

**Демо-аккаунты:** админ `admin@cinekg.kg` / `admin123`, пользователь `user@cinekg.kg` / `user123`

Сайт подключается к базе Supabase проекта автоматически (адрес и публичный ключ прописаны в `services/supabase.ts`). Чтобы подключить свою базу, задай `VITE_SUPABASE_URL` и `VITE_SUPABASE_KEY` в `.env`.

### Реальные фильмы из TMDB
Без ключа сайт работает на встроенных демо-фильмах. Чтобы подключить настоящие постеры, трейлеры и актёров:
1. Зарегистрируйся на https://www.themoviedb.org → Settings → API → получи **API Key**.
2. Скопируй `.env.example` в `.env` и впиши `VITE_TMDB_KEY=твой_ключ`.
3. Перезапусти `npm run dev`.

---

## ☁️ Деплой на Vercel

1. Залей проект на GitHub.
2. На https://vercel.com → **Add New Project** → выбери репозиторий (Vercel сам определит Vite).
3. По желанию в **Settings → Environment Variables** добавь `VITE_TMDB_KEY` (настоящие фильмы) и остальные переменные из `.env.example`. База Supabase подключится и без настроек.
4. Deploy. Файл `vercel.json` уже настроен, чтобы роуты React Router работали после перезагрузки страницы.

### Telegram-уведомления о заказах (бонус)
1. Создай бота у @BotFather → получи токен.
2. Напиши боту что-нибудь, затем открой `https://api.telegram.org/bot<ТОКЕН>/getUpdates` → возьми `chat.id`.
3. В Vercel добавь `TELEGRAM_BOT_TOKEN` и `TELEGRAM_CHAT_ID`.
Серверная функция `api/telegram.ts` отправит сообщение при каждом заказе (токен не попадает в браузер).

---

## ✅ Чек-лист требований

| Требование | Где реализовано |
|---|---|
| **Онлайн-просмотр** | `pages/OnlinePage.tsx`, `pages/WatchPage.tsx`, свой плеер `components/online/VideoPlayer.tsx`: онлайн-билет 199 сом на 48 часов, перемотка, скорость, полный экран, горячие клавиши, «продолжить с того же места» (прогресс в базе) |
| **База данных** | Supabase PostgreSQL: схема и правила доступа в `supabase/migrations/001_schema.sql`, залы и сеансы в `supabase/migrations/002_sessions.sql`, возвраты и промокоды в `supabase/migrations/003_refunds_promo.sql`, ночное продление без демо-фильмов в `supabase/migrations/004_extend_real_movies.sql`, начальные данные в `supabase/seed.sql`, клиент в `services/backend.ts` |
| Корзина | `features/cart/cartSlice.ts`, `pages/CartPage.tsx` |
| Бронь / покупка билета | `pages/BookingPage.tsx`, `components/booking/SeatMap.tsx` — схема зала, бронь места на 10 минут (серверная функция `hold_seat`, два человека не займут одно место) |
| Регистрация / логин | `pages/LoginPage.tsx`, `pages/RegisterPage.tsx`, `features/auth/authSlice.ts` |
| Заказ / купить / оформить заказ | `pages/CheckoutPage.tsx` → `pages/OrderSuccessPage.tsx` (билет с QR-кодом) |
| Админ-панель | `/admin`: обзор, сеансы, кинобар, заказы, пользователи |
| **Сеансы в базе** | таблицы `halls` и `sessions`, страница `pages/admin/SessionsPage.tsx`: добавить / изменить / удалить сеанс, «Заполнить на 7 дней». База не даёт поставить два сеанса в один зал на одно время (ограничение EXCLUDE), не даёт удалить сеанс с проданными билетами (RLS) и сама считает цену билета (+200 сом за VIP-ряд). Каждую ночь задача pg_cron продлевает расписание на неделю вперёд |
| Подробное описание товара | `pages/MovieDetailsPage.tsx` — трейлер, актёры, сеансы, отзывы |
| Поиск по имени | `components/movies/SearchBar.tsx` (с debounce) |
| Фильтрация | жанры и сортировка в `components/movies/Filters.tsx`, категории в кинобаре |
| Добавить / удалить товар | `pages/admin/ProductsPage.tsx` (полный CRUD) |
| Переводчик KG-RU-EN | `i18n/` + `components/layout/LangSwitcher.tsx` |
| Адаптивный дизайн | все стили в `styles/`, брейкпоинты 900/560px |
| Бургер-меню | `components/layout/MobileMenu.tsx` |
| Тема день / ночь | `features/ui/uiSlice.ts`, `components/layout/ThemeToggle.tsx` |
| Избранное | `features/favorites/favoritesSlice.ts`, `pages/FavoritesPage.tsx` |
| Отзывы / рейтинг | `components/reviews/*` — звёзды 1–5 и средний рейтинг |
| Данные через API | TMDB API (`api/tmdb.ts`) через RTK Query (`app/api.ts`) |
| **Дополнительно** | |
| JWT Auth + Private Routes | Supabase Auth выдаёт JWT, `features/auth/authSlice.ts`, `routes/PrivateRoute.tsx` |
| Role-based access | `<PrivateRoute role="admin" />` в интерфейсе и правила RLS в базе (только админ меняет товары и статусы заказов) |
| Пагинация | `components/ui/Pagination.tsx` (каталог и заказы в админке) |
| Admin CRUD | сеансы, товары кинобара, статусы заказов, роли |
| Loading skeleton | `components/ui/Skeleton.tsx` |
| Error boundary | `components/ui/ErrorBoundary.tsx` |
| Статистика (recharts) | `pages/admin/DashboardPage.tsx` — выручка, оплата, статусы |
| Multilanguage (i18n) | i18next, 3 языка |
| Image upload (Cloudinary) | `services/integrations.ts` + кнопка в форме товара |
| Оплата (демо) | форма карты с проверкой номера по алгоритму Луна |
| **Бонусы** | |
| Telegram-бот | `api/telegram.ts` |
| Возврат билета | Кнопка «Вернуть заказ» на странице заказа. Сервер (`refund_order`) разрешает возврат не позже чем за 30 минут до сеанса и если онлайн-фильм ещё не смотрели; триггер освобождает места и забирает онлайн-доступ. Админ может отменить любой заказ — места тоже освободятся |
| Промокоды | Поле на странице оформления, CRUD в админке (`pages/admin/PromosPage.tsx`). Список кодов видит только админ (RLS), скидку считает сервер в `create_order`. Демо-коды: `KINO10`, `OKURMEN` (15%), `STUDENT20` |
| Профиль | Смена имени и пароля (`components/profile/ProfileSettings.tsx`); поменять себе роль нельзя — права на запись есть только у столбца name |
| Похожие фильмы | На странице фильма: TMDB /similar или фильмы с общими жанрами в демо-режиме |
| Уведомления админу | Новые заказы приходят в админку сразу через Supabase Realtime: всплывающее уведомление, таблицы и графики обновляются сами |
| ChatBot «Киногид» | `components/chat/ChatBot.tsx`, логика `services/recommender.ts`, состояние `features/chat/chatSlice.ts` (createAsyncThunk). Понимает запросы на русском, кыргызском и английском («что-нибудь смешное на вечер», «бүгүн балдар менен», «something scary»), подбирает фильмы по настроению и жанру, показывает ближайшие сеансы из базы и ведёт сразу к выбору мест. Работает без платных ключей |
| Realtime | Supabase Realtime в `hooks/useSeatLocks.ts`: открой один сеанс в двух браузерах под разными аккаунтами, и места блокируются у обоих вживую |

---

## 🗂 Структура

```
src/
├── api/            # TMDB + демо-данные
├── app/            # store, RTK Query api, типизированные хуки
├── features/       # Redux-слайсы: auth, cart, favorites, ui
├── services/       # Supabase-клиент, запросы к базе, видео для онлайн-просмотра
├── hooks/          # useDebounce, useSeatLocks (realtime)
├── i18n/           # переводы ky / ru / en
├── components/     # ~45 компонентов: layout, ui, movies, booking, cart, admin...
├── pages/          # 17 страниц (лениво загружаются)
├── routes/         # PrivateRoute
├── styles/         # дизайн-система на CSS-переменных
└── utils/          # форматирование, валидация
```

## 🗄 База данных (Supabase)

Таблицы: `profiles` (роль admin/user), `products` (кинобар), `seat_locks` (бронь и проданные места), `orders`, `reviews`, `online_access` (купленный онлайн-доступ), `watch_progress` (где остановился зритель).

- **Безопасность:** на всех таблицах включён RLS. Пользователь видит только свои заказы и покупки, менять товары и статусы может только админ.
- **Серверная логика** (PostgreSQL-функции): `hold_seat` атомарно держит место, `create_order` проверяет бронь, продаёт места, **сам пересчитывает сумму** по ценам из базы и выдаёт онлайн-доступ, `set_role` меняет роль.
- **Регистрация:** при новом пользователе триггер создаёт профиль.

> ⚠️ По умолчанию Supabase требует подтверждать почту при регистрации. Для демо выключи это: Supabase → Authentication → Sign In / Providers → Email → **Confirm email** (выкл).

### Онлайн-просмотр
Показывать коммерческие фильмы без лицензии нельзя, поэтому в демо каждому фильму подставляется один из открытых фильмов Blender Foundation (Sintel, Tears of Steel, Big Buck Bunny, Elephants Dream, лицензия CC BY). Источники лежат в `services/streams.ts`. В реальном сервисе там будет ссылка на лицензированный поток с вашего CDN.

**Вход через Google (OAuth 2.0).** Кнопка на страницах входа и регистрации (`components/auth/GoogleButton.tsx`, `loginWithGoogle` в `services/backend.ts`). Пока провайдер не включён, кнопка сообщает «ещё не настроен». Как включить:
1. Google Cloud Console → APIs & Services → Credentials → Create credentials → OAuth client ID → Web application.
2. Authorized redirect URI: `https://gpxoewpwuxqamicgqbik.supabase.co/auth/v1/callback`.
3. Client ID и Client Secret вставить в Supabase → Authentication → Sign In / Providers → Google → Enable.
В Supabase → Authentication → URL Configuration уже разрешены адреса возврата `https://cinekg-xzzv.vercel.app/login` и `http://localhost:5173/login`.

**Идеи для развития:** вход через GitHub (так же, как Google), Stripe Checkout, отправка билета на почту.

---

## 🎤 План презентации (5 минут)

1. **Проблема и идея** (30 с): купить билет в кино в Бишкеке онлайн неудобно. CineKG позволяет выбрать фильм, место и попкорн за минуту.
2. **Демо пользователя** (2 мин): главная → фильм → трейлер → сеанс → выбор мест (показать realtime в двух браузерах) → кинобар → корзина → оплата → билет с QR. Затем «Смотреть онлайн» → оплата → плеер; закрыть и открыть снова, чтобы показать продолжение с того же места.
3. **Фичи** (1 мин): поиск и фильтры, избранное, отзывы, KG/RU/EN, тема день/ночь, мобильная версия.
4. **Админка** (1 мин): графики, CRUD товаров, статусы заказов, роли.
5. **Техническая часть** (30 с): Redux Toolkit + RTK Query, база Supabase (PostgreSQL + RLS + realtime), JWT + приватные роуты, lazy loading, Error Boundary, деплой на Vercel.
