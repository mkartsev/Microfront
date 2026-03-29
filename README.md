# Microfront (Module Federation)

Монорепозиторий с host и remote на **Vite + Vue 3**, **Module Federation** (`@module-federation/vite`), общим пакетом **`core`**.

## Приложения

| Путь            | Роль   | Dev URL              |
| --------------- | ------ | -------------------- |
| `apps/host`     | хост   | http://localhost:3000 |
| `apps/remote`   | ремоут | http://localhost:3001 |

Состав приложений задаётся в `apps.manifest.json`.

## Запуск

```sh
yarn dev
```

Поднимает `yarn workspace remote dev` и `yarn workspace host dev`.

## Сборка

```sh
yarn workspace remote build
yarn workspace host build
```

## Пакет `core`

- Код: `packages/core`.
- Точки входа: `packages/core/package.json` → поле **`exports`** (`core/auth`, `core/types`, `core/navigation`, `core/manifest`, `core/api`).
- В приложениях импорты из **подмодулей** (`core/auth`, …), не из корня `core`.
- Корневой `packages/core/index.ts` реэкспортирует публичный API.

### Federation

В `shared` у host и remote: **`core`** с **`singleton: true`** и те же версии **`vue`**, **`pinia`**, **`vue-router`**, что на одной вкладке используется один экземпляр `core` и общие `ref` авторизации.

**`mock-api`** в `shared` не входит.

## Авторизация

- Реализация: **`packages/core/auth/index.ts`**.
- API: **`useAuth()`** (login / logout / refresh), **`useCoreAuthSession()`** (реактивные `user`, `isAuthenticated`), **`getAuthStatus()`** (синхронно `isAuthenticated` и `roles`), **`fetchCurrentUser()`**, **`getAccessToken()`**, **`refreshSession()`**, **`setAuthUser()`**, **`clearAuthSession()`**.
- **Access token** хранится в памяти; **refresh token** — в cookie через заголовок **`Set-Cookie`** от бэкенда. Клиентский код не выставляет refresh через `document.cookie`. В dev cookie задаёт MSW на хосте ([cookies в MSW](https://mswjs.io/docs/http/mocking-responses/cookies/)).
- **`apps/host/src/stores/auth.store.ts`** — Pinia-фасад над `core/auth` для UI хоста и DevTools.
- Хост: **`useAuthStore()`** или прямое обращение к `core/auth`.
- Ремоут: **`getAuthStatus()`**, **`useCoreAuthSession()`**, при необходимости **`useAuth()`**; store хоста не импортируется.
- Состояние auth между host и remote синхронизируется через общий shared-модуль **`core`**, без глобального моста на `window` для сессии.

## MSW (только dev)

- Пакет **`mock-api`**: обёртка над MSW, хэндлеры хоста в `apps/host/src/mocks`, ремоута — в `apps/remote/src/mocks`.
- Подключение: `import.meta.env.DEV` в `apps/host/src/main.ts` и в `apps/remote/src/entry.ts`; в production-бандл хэндлеры не попадают.
- Worker и реестр scope-хэндлеров для нескольких чанков: глобал **`window.__MICROFRONT_MSW_STATE__`** (см. `packages/mock-api/browser.ts`).
- В `apps/host/public` лежит **`mockServiceWorker.js`** для MSW; при деплое это статический файл, не часть логики авторизации.
