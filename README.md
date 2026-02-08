# Заявки на объектах

Система управления заявками на объектах с веб-версией и мобильным приложением.

## Структура проекта

```
tickets-system/
├── apps/
│   ├── web/          # Next.js 14 веб-приложение
│   └── mobile/       # React Native + Expo мобильное приложение
├── packages/
│   └── shared/       # Общие типы и константы
├── supabase/
│   └── migrations/   # SQL миграции для Supabase
└── package.json      # Корневой package.json (workspaces)
```

## Технологии

- **Frontend (веб):** Next.js 14, React 18, TypeScript, Tailwind CSS
- **Frontend (мобильное):** React Native, Expo, TypeScript
- **Backend:** Next.js API Routes, Supabase
- **База данных:** PostgreSQL (Supabase)
- **Авторизация:** Supabase Auth
- **Хранилище файлов:** Supabase Storage
- **Деплой:** Vercel (веб), Expo (мобильное)

## Быстрый старт

### 1. Настройка Supabase

1. Создайте проект на [supabase.com](https://supabase.com)
2. Выполните SQL из `supabase/migrations/001_initial_schema.sql` в SQL Editor
3. Скопируйте URL и ключи проекта

### 2. Веб-версия

```bash
cd apps/web
cp .env.local.example .env.local
# Заполните .env.local вашими ключами Supabase
npm install
npm run dev
```

Откройте [http://localhost:3000](http://localhost:3000)

### 3. Мобильное приложение

```bash
cd apps/mobile
cp .env.example .env
# Заполните .env вашими ключами Supabase
npm install
npx expo start
```

Отсканируйте QR-код в Expo Go.

## Тестовые пользователи

| Роль | Email | Пароль |
|------|-------|--------|
| Администратор | r.ermolaev@kari.com | задать при создании |
| Менеджер | romanermolaev4@bk.ru | задать при создании |
| Сотрудник | romanermolaev54@gmail.com | задать при создании |

## Функционал

- Регистрация и авторизация
- Создание заявок с вложениями
- Просмотр и фильтрация заявок
- Изменение статусов и назначение исполнителей
- Комментарии к заявкам
- Push-уведомления (мобильная версия)
- Дашборд со статистикой
- Управление пользователями (admin)
- Realtime обновления через Supabase

## Роли

- **Администратор** — полный доступ
- **Менеджер** — управление заявками своего раздела
- **Сотрудник** — создание и просмотр своих заявок

## Разделы заявок

1. **Слаботочное оборудование:** Антикражные рамки, Видеонаблюдение, Музыка, Телевизоры
2. **Проектирование:** Планировки, Проекты АР/ЭОМ/ОВиК, Заказ оборудования
3. **Закупки:** (расширяемый раздел)
