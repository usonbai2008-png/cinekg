# 🎬 CineKG — онлайн-кинотеатр

Финальный проект: сайт кинотеатра с бронированием мест в реальном времени, кинобаром, корзиной, оплатой, электронными билетами (QR) и админ-панелью.

**Стек:** React 19 · TypeScript · Vite · Redux Toolkit + RTK Query · React Router 7 · i18next (KG/RU/EN) · Framer Motion · Recharts · TMDB API

---

## 🚀 Запуск

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # продакшн-сборка
```

**Демо-админ:** `admin@cinekg.kg` / `admin123`

### Реальные фильмы из TMDB
Без ключа сайт работает на встроенных демо-фильмах. Чтобы подключить настоящие постеры, трейлеры и актёров:
1. Зарегистрируйся на https://www.themoviedb.org → Settings → API → получи **API Key**.
2. Скопируй `.env.example` в `.env` и впиши `VITE_TMDB_KEY=твой_ключ`.
3. Перезапусти `npm run dev`.

---

## ☁️ Деплой на Vercel

1. Залей проект на GitHub.
2. На https://vercel.com → **Add New Project** → выбери репозиторий (Vercel сам определит Vite).
3. В **Settings → Environment Variables** добавь `VITE_TMDB_KEY` (и по желанию остальные из `.env.example`).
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
| Корзина | `features/cart/cartSlice.ts`, `pages/CartPage.tsx` |
| Бронь | `pages/BookingPage.tsx`, `components/booking/SeatMap.tsx` — схема зала, бронь места на 10 минут с таймером |
| Регистрация / логин | `pages/LoginPage.tsx`, `pages/RegisterPage.tsx`, `features/auth/authSlice.ts` |
| Заказ / купить / оформить заказ | `pages/CheckoutPage.tsx` → `pages/OrderSuccessPage.tsx` (билет с QR-кодом) |
| Админ-панель | `/admin`: обзор, кинобар, заказы, пользователи |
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
| JWT Auth + Private Routes | `services/jwt.ts`, `routes/PrivateRoute.tsx` |
| Role-based access | `<PrivateRoute role="admin" />`, назначение ролей в `/admin/users` |
| Пагинация | `components/ui/Pagination.tsx` (каталог и заказы в админке) |
| Admin CRUD | товары кинобара, статусы заказов, роли |
| Loading skeleton | `components/ui/Skeleton.tsx` |
| Error boundary | `components/ui/ErrorBoundary.tsx` |
| Статистика (recharts) | `pages/admin/DashboardPage.tsx` — выручка, оплата, статусы |
| Multilanguage (i18n) | i18next, 3 языка |
| Image upload (Cloudinary) | `services/integrations.ts` + кнопка в форме товара |
| Оплата (демо) | форма карты с проверкой номера по алгоритму Луна |
| **Бонусы** | |
| Telegram-бот | `api/telegram.ts` |
| Realtime | `hooks/useSeatLocks.ts`: открой бронь в двух вкладках, и места будут блокироваться в обеих вживую |

---

## 🗂 Структура

```
src/
├── api/            # TMDB + демо-данные
├── app/            # store, RTK Query api, типизированные хуки
├── features/       # Redux-слайсы: auth, cart, favorites, ui
├── services/       # "бэкенд": пользователи, JWT, заказы, места, отзывы
├── hooks/          # useDebounce, useSeatLocks (realtime)
├── i18n/           # переводы ky / ru / en
├── components/     # ~45 компонентов: layout, ui, movies, booking, cart, admin...
├── pages/          # 17 страниц (лениво загружаются)
├── routes/         # PrivateRoute
├── styles/         # дизайн-система на CSS-переменных
└── utils/          # форматирование, валидация
```

## 🔧 Как устроен «бэкенд»

`services/backend.ts` — это мини-сервер на localStorage: асинхронные функции с задержкой, проверка JWT и ролей. Компоненты обращаются к нему **только через RTK Query** (`app/api.ts`), поэтому его можно заменить на Firebase, MockAPI или свой Express + MongoDB, поменяв один файл и не трогая UI.

**Идеи для развития:** Firebase Auth (вход через Google/GitHub) и Firestore `onSnapshot` для настоящего realtime между устройствами, Stripe Checkout, отправка билета на почту (EmailJS), чат-бот «посоветуй фильм».

---

## 🎤 План презентации (5 минут)

1. **Проблема и идея** (30 с): купить билет в кино в Бишкеке онлайн неудобно. CineKG позволяет выбрать фильм, место и попкорн за минуту.
2. **Демо пользователя** (2 мин): главная → фильм → трейлер → сеанс → выбор мест (показать realtime в двух вкладках) → кинобар → корзина → оплата → билет с QR.
3. **Фичи** (1 мин): поиск и фильтры, избранное, отзывы, KG/RU/EN, тема день/ночь, мобильная версия.
4. **Админка** (1 мин): графики, CRUD товаров, статусы заказов, роли.
5. **Техническая часть** (30 с): Redux Toolkit + RTK Query, JWT + приватные роуты, lazy loading, Error Boundary, деплой на Vercel.
