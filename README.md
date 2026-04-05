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
- Точки входа: `packages/core/package.json` → поле **`exports`** (`core/auth`, `core/types`, `core/navigation`, `core/remotes`, `core/api`).
- В приложениях импорты из **подмодулей** (`core/auth`, …), не из корня `core`.
- Корневой `packages/core/index.ts` реэкспортирует публичный API.

### Federation

В `shared` у host и remote: **`core`** с **`singleton: true`** и те же версии **`vue`**, **`pinia`**, **`vue-router`**, что на одной вкладке используется один экземпляр `core` и общие `ref` авторизации.

### Remotes

- Статическая правда о приложениях: `apps.manifest.json`.
- Рантайм-источник remotes: `packages/core/remotes/index.ts`.
- Публичный API remotes: `export const remotes`, `export const currentRemote`.

## Авторизация

- Реализация: **`packages/core/auth/index.ts`**.
- API: **`useAuth()`** (login / logout / refresh), **`useCoreAuthSession()`** (реактивные `user`, `isAuthenticated`), **`getAuthStatus()`** (синхронно `isAuthenticated` и `roles`), **`fetchCurrentUser()`**, **`getAccessToken()`**, **`refreshSession()`**, **`setAuthUser()`**, **`clearAuthSession()`**.
- **Access token** хранится в памяти; **refresh token** — в cookie через заголовок **`Set-Cookie`** от бэкенда. Клиентский код не выставляет refresh через `document.cookie`.
- **`apps/host/src/stores/auth.store.ts`** — Pinia-фасад над `core/auth` для UI хоста и DevTools.
- Хост: **`useAuthStore()`** или прямое обращение к `core/auth`.
- Ремоут: **`getAuthStatus()`**, **`useCoreAuthSession()`**, при необходимости **`useAuth()`**; store хоста не импортируется.
- Состояние auth между host и remote синхронизируется через общий shared-модуль **`core`**, без глобального моста на `window` для сессии.
- Для локальной разработки поднимайте **`apps/server`** (Better Auth и API).
