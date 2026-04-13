# Microfront (Module Federation)

Менеджер пакетов: **Yarn** **4.13.0** (закреплено в корневом **`package.json`** в поле **`packageManager`**).

Монорепозиторий с host и remote на **Vite + Vue 3**, **Module Federation** (`@module-federation/vite`), общим пакетом **`core`**.

## Приложения

| Путь            | Роль   | Dev URL              |
| --------------- | ------ | -------------------- |
| `apps/host`     | хост   | http://localhost:3000 |
| `apps/remote`   | ремоут | http://localhost:3001 |
| `apps/server`   | локальный API (Express), см. ниже | http://localhost:4000 |

Состав приложений задаётся в `apps.manifest.json` (для Vite-приложений; **`apps/server`** в манифест не входит).

## Запуск

Корневой скрипт **`yarn dev`** поднимает **хост** (`apps/host`) и **dev-сервер** (`apps/server`). Ремоуты из `apps.manifest.json` **по умолчанию не стартуют** — их Vite нужно запускать отдельно, если работаете только с хостом и API.

Чтобы поднять **хост, server и один ремоут**, укажите **`id`** приложения из `apps.manifest.json`:

```sh
yarn dev --app <appId>
```

Пример для ремоута с `id: "remote"`:

```sh
yarn dev --app remote
```

Несколько ремоутов: `yarn dev --app remote,other`. Все приложения из манифеста: `yarn dev --all`.

### Локальный dev-сервер: `apps/server`

Для **локальной разработки** в репозитории есть отдельное приложение **`apps/server`** на **Express**: упрощённый бэкенд, когда **нет готового продакшен-API** или нужно отладить фронт изолированно.

- **Моковые данные** — например список и детали статей (маршруты в **`articles.ts`**) вместо реального сервиса.
- **Авторизация для проверки сценариев** — маршруты в **`auth.ts`**: логин, refresh-токен в **cookie**, выдача **JWT**, **`/api/me`**, согласованные с **`core/auth`** на клиенте (можно прогнать вход, сессию и выход без внешнего IdP).
- **CORS** разрешён для origin с **localhost** / **127.0.0.1** с **`credentials`** (для cookie-сессии с хоста/ремоута).
- Порт по умолчанию **4000** (переменная **`PORT`** в env). Запуск отдельно: **`yarn workspace server dev`**.

Хост в dev по умолчанию ожидает auth API на **`http://localhost:4000`** (см. **`VITE_AUTH_BASE_URL`**).

## Файлы окружения по приложениям

Для **каждого Vite-приложения** в `apps/` (хост и каждый ремоут) положите рядом с приложением **три файла**:

| Файл | Назначение |
| ---- | ---------- |
| **`.env`** | Режим production |
| **`.env.dev`** | Режим **`dev`** |
| **`.env.stage`** | Режим **`stage`** |

Отдельно в репозитории лежат **`apps/<app>/.env.example`** — примеры переменных без секретов.

Vite объединяет **`.env`** и **`.env.[mode]`** для выбранного `mode` и подставляет переменные с префиксом **`VITE_`** в **`import.meta.env`**; в конфиге — через **`loadEnv(mode, …)`** (например URL ремоутов в **`apps/host/vite.config.ts`**). Для **`production`** (`vite build`) при необходимости используйте **`.env.production`** — см. [Env Variables and Modes](https://vite.dev/guide/env-and-mode.html) в документации Vite.

**Хост** в своих env-файлах должен знать **полные URL всех ремоутов** из `apps.manifest.json`: для сборок **не в локальном dev** задаются переменные **`VITE_REMOTE_<ID>`** (см. ниже). Иначе сборка хоста завершится ошибкой о незаданном `remoteEntry.js` для ремоута.

Шаблоны с примерами переменных:

- **`apps/host/.env.example`** — авторизация, API хоста, **`VITE_REMOTE_*`** для каждого `id` из манифеста.
- **`apps/remote/.env.example`** — API ремоута (`VITE_API_URL` и др.).

## Переменные окружения (`VITE_*`)

Файлы вида **`apps/<app>/.env.[mode]`** (например **`.env.dev`**) и шаблон **`apps/host/.env.example`**. Значения подставляет Vite в **`import.meta.env`** (рантайм) или в **`vite.config.ts`** через **`loadEnv`** (только при старте dev-сервера / сборке).

| Переменная | Где задаётся | Назначение |
| ---------- | ------------ | ---------- |
| **`VITE_AUTH_BASE_URL`** | Хост, `apps/host/src/main.ts` | База URL сервера авторизации: `dataManager.setAuthBaseUrl`, запросы **`core/auth`** с **`scope: 'auth'`**. Если не задана, в **dev** используется `http://localhost:4000`. |
| **`VITE_API_URL`** | Хост, `apps/host/src/main.ts` | База прикладного API приложения-хоста: `setHostBaseUrl`, вызовы с **`scope: 'host'`** или без scope. Если не задана, в **dev** используется `http://localhost:3000`. |
| **`VITE_API_URL`** | Ремоут, `apps/remote/src/entry.ts` | База бэкенда для ремоута: `setRemoteBaseUrl`, **`scope: 'remote'`** (отдельный бандл и свой `.env`, не путать с хостом). |
| **`VITE_REMOTE_<ID>`** | Хост, только **`apps/host/vite.config.ts`** (сборка / старт Vite) | Полный URL **`remoteEntry.js`** для Module Federation. **`<ID>`** — `id` приложения из **`apps.manifest.json`**, в имени переменной — в **UPPER_SNAKE** (пример: `id: "remote"` → **`VITE_REMOTE_REMOTE`**). В **dev / development** из env **не** берётся: entry строится как `http://localhost:<port>/remoteEntry.js` по **порту из манифеста**. В **production** (и прочих не-dev режимах сборки) переменная **обязательна**, иначе сборка хоста завершится ошибкой. В рантайме Vue-кодом хоста не читается. |

## Сборка

У Vite-приложений три сценария сборки (см. **`package.json`** в **`apps/host`** и **`apps/remote`**):

| Скрипт в приложении | Режим Vite (`--mode`) | Типичные env-файлы |
| ------------------- | --------------------- | ------------------ |
| **`build`** | **`production`** | **`.env`**, **`.env.production`** |
| **`build:dev`** | **`dev`** | **`.env`**, **`.env.dev`** |
| **`build:stage`** | **`stage`** | **`.env`**, **`.env.stage`** |

Артефакты попадают в **`dist/`** внутри соответствующего приложения.

### С корня монорепозитория (Turbo)

- **`yarn build`** — сборка **хоста и ремоута** в режиме **production** (`turbo run build --filter=host --filter=remote`).
- **`yarn build:stage`** — то же для режима **stage** (`build:stage` в обоих приложениях).
- **`yarn build:dev`** — сборка **prod-подобного** dev-бандла (`vite build --mode dev`) во всех workspace, где объявлен скрипт **`build:dev`** (обычно хост и ремоут).

Перед сборкой **хоста** в режимах **stage** или **production** задайте в env соответствующего режима **`VITE_REMOTE_<ID>`** для каждого ремоута из **`apps.manifest.json`** (см. таблицу выше). Ремоуты логично собирать **до** или **вместе** с хостом; при деплое сначала выкладывайте статику ремоутов, затем URL в переменных хоста должны указывать на уже доступные **`remoteEntry.js`**.

### Один проект

Имя workspace совпадает с **`name`** в **`apps/<app>/package.json`** (`host`, `remote`):

```sh
yarn workspace host build
```

```sh
yarn workspace remote build
```

Режим **stage** для одного приложения:

```sh
yarn workspace host build:stage
yarn workspace remote build:stage
```

Режим **dev** (сборка с **`--mode dev`**, например для проверки бандла):

```sh
yarn workspace host build:dev
yarn workspace remote build:dev
```

Просмотр собранного приложения: **`yarn workspace host preview`** / **`yarn workspace remote preview`** (в каталоге приложения после сборки).

## Пакет `core`

Общий слой для хоста и ремоутов: HTTP-клиент, авторизация и сессия, чтение манифеста ремоутов, утилиты путей, общие типы и Vite-плагин Vue для корректного HMR при Module Federation.

Код: **`packages/core`**. В **`package.json`** пакета поле **`exports`** задаёт подмодули — в приложениях удобнее импортировать **с подпутей**, а не через глубокие относительные пути:

| Подмодуль | Пример импорта | Содержимое |
| --------- | -------------- | ---------- |
| **`core`** | `import { … } from 'core'` | **Реэкспорт из корня** (`index.ts`): **`dataManager`**, публичное из **`auth`**, **`remotes`**, функции **`navigation`**, типы из **`types`**. |
| **`core/api`** | `import dataManager from 'core/api'` | Класс **`DataManager`**: axios, **`get` / `post` / `put` / `patch` / `delete`**, **`getFile`**. Типы: **`ApiScope`**, **`RequestOptions`**, **`RequestResult`**, и др. |
| **`core/auth`** | `import { useAuth, getAccessToken } from 'core/auth'` | Композабл **`useAuth()`** (login, logout, refresh, реактивные user / isAuthenticated). **`getAccessToken()`** — access token из памяти (модуль **`token.ts`** без зависимости от `api`, чтобы не было цикла). |
| **`core/remotes`** | `import { remotes, currentRemote, … } from 'core/remotes'` | Парсинг **`apps.manifest.json`**: список **`remotes`**, реактивные **`currentRemote`** и **`currentRemoteSubpath`**, **`syncCurrentRemote(path, fullPath)`** для синхронизации с роутером хоста. |
| **`core/navigation`** | `import { normalizeBasePath, … } from 'core/navigation'` | **`normalizeBasePath`**, **`normalizeSubpath`**, **`subpathFromHostFullPath`** — согласование базового пути ремоута и «хвоста» вложенного маршрута. |
| **`core/types`** | `import type { User, AppConfig } from 'core/types'` | Общие TypeScript-типы: пользователь и роли, конфиг приложения из манифеста, сессия/токены, пропсы для монтирования ремоута, опции snackbar. |
| **`core/plugins/federation-vue`** | `import { federationVuePlugin } from 'core/plugins/federation-vue'` | Обёртка над **`@vitejs/plugin-vue`**: уникальный **`componentIdGenerator`** по **`scope`**, чтобы HMR ремоута не пересекался с хостом при одинаковых путях к SFC. |

Корневой **`packages/core/index.ts`** реэкспортирует публичный API для импорта из **`core`**.

### Авторизация

- Реализация: **`packages/core/auth/index.ts`** (внутри: загрузка пользователя с **`/api/me`**, JWT с **`/api/auth/refresh`**, **`scope: 'auth'`**).
- Публичный API: **`useAuth()`** — **`login`**, **`logout`**, **`refresh`**, реактивные **`user`** и **`isAuthenticated`**; **`getAccessToken()`** — access token в памяти для **`dataManager`**.
- **Refresh token** приходит в **cookie** (**`Set-Cookie`** с бэкенда); клиент не задаёт refresh через **`document.cookie`**.
- **`apps/host/src/stores/auth.store.ts`** — тонкий Pinia-фасад над **`useAuth()`** для UI хоста и DevTools; в компонентах предпочтительно **`useAuth()`** из **`core/auth`**.
- Ремоуты не импортируют store хоста; используют **`useAuth()`** / **`getAccessToken()`** из **`core/auth`** при необходимости.
- Для локальной разработки поднимайте **`apps/server`** (Express: моки API и проверка авторизации — см. раздел **«Локальный dev-сервер»** выше).

### HTTP: `dataManager` (`core/api`)

- Один синглтон на вкладку: **`import dataManager from 'core/api'`** (axios, без Vue/Pinia в слое API).
- Три базовых origin: **`setAuthBaseUrl`** (сервер авторизации, запросы с **`scope: 'auth'`**), **`setHostBaseUrl`** (прикладной API хоста, **`scope: 'host'`** или область по умолчанию), **`setRemoteBaseUrl`** (API ремоута, **`scope: 'remote'`**). Область по умолчанию задаётся **`setDefaultScope('host')`** или **`setDefaultScope('remote')`**; в каждом запросе можно передать **`scope`** явно.
- Хост в **`apps/host/src/main.ts`**: задаёт auth и host base URL, **`setDefaultScope('host')`**, затем инициализация сессии через **`useAuth().refresh()`** (внутри — загрузка пользователя и JWT).
- Ремоут в **`apps/remote/src/entry.ts`**: при монтировании — **`setRemoteBaseUrl`** из **`VITE_API_URL`**, **`setDefaultScope('remote')`**; при размонтировании — сброс remote-базы и возврат **`setDefaultScope('host')`**.
- Заголовок **`Authorization: Bearer …`** подставляется из **`getAccessToken()`** (см. **`core/auth/token`**), чтобы **`dataManager`** не импортировал весь модуль **`auth`**.

### Module Federation и один экземпляр `core`

В **`shared`** у host и remote пакет **`core`** с **`singleton: true`** (и согласованные версии **`vue`**, **`pinia`**, **`vue-router`**). На одной вкладке один экземпляр **`core`**, общие **`ref`** сессии авторизации. Состояние сессии не требует отдельного «моста» через **`window`**.

## Пакет `ui`

Общий **визуальный слой** на **Vue 3** и **Vuetify 4**: единая настройка темы и иконок, переиспользуемые компоненты. Код: **`packages/ui`**. Зависимость **`@tabler/icons-webfont`** — иконки Tabler в виде веб-шрифта. **`vue`** и **`vuetify`** объявлены как **peerDependencies** (версии согласуются с приложениями).

В **`package.json`** поле **`exports`**:

| Путь | Назначение |
| ---- | ---------- |
| **`ui`** (корень) | **Реэкспорт из корня** (`index.ts`): **`createAppVuetify`**, компоненты **`Card`**, **`ConfirmDialog`**, **`Gradient`**. |
| **`ui/vuetify.plugin`** | Тот же модуль, что и фабрика Vuetify — можно подключать точечно (`./plugins/vuetify.ts`). |
| **`ui/styles/shared.css`** | Общие стили пакета (заготовка под глобальные правки). |
| **`ui/styles/vuetify.settings.scss`** | Параметры **`@use 'vuetify/settings'`** (типографика, шрифты, отступы и т.д.); в хосте и ремоуте путь к файлу задаётся в **`vite.config.ts`** для **`vite-plugin-vuetify`**. |

**Стили Vuetify и ремоуты.** Ремоуты **не** тянут в свой бандл глобальные стили Vuetify: в **`apps/remote/vite.config.ts`** у **`vite-plugin-vuetify`** задано **`styles: 'none'`**. Базовые стили и тема подключаются **на хосте**; страница хоста уже содержит нужный CSS, когда монтируется микрофронт.

### Изоляция стилей ремоутов

CSS ремоута собирается так, чтобы не пересекаться с разметкой и стилями хоста **вне** узла монтирования:

1. **Префикс при сборке.** В **`apps/remote/vite.config.ts`** в PostCSS подключён **`postcss-prefix-selector`**: к селекторам в **всём** CSS бандла ремоута (в том числе из SFC со **`scoped`**) добавляется префикс **`[data-remote="<id>"]`**. Значение **`<id>`** берётся из **`id`** приложения в **`apps.manifest.json`** (тот же идентификатор, что у ремоута в Module Federation).

2. **Глобальные селекторы.** Для **`html`**, **`body`** и **`:root`** в **`transform`** плагина задана особая логика: они не превращаются в «голые» глобальные правила, а привязываются к контейнеру с **`data-remote`**, чтобы не затрагивать документ целиком.

3. **Где висит атрибут.** На хосте контейнер ремоута — **`apps/host/src/components/RemoteMount.vue`**: на корневой **`div`** монтирования выставляется **`:data-remote="remoteId"`**. Селекторы из п. 1 совпадают с этим узлом, поэтому стили ремоута действуют только внутри него.

4. **Автономный dev ремоута.** При запуске **`apps/remote`** отдельно корневой элемент в **`apps/remote/index.html`** должен иметь **`data-remote`** с **тем же значением**, что и **`id`** в **`apps.manifest.json`** (иначе префиксованный CSS не попадёт в разметку).

### `createAppVuetify`

Функция **`createAppVuetify(options?)`** в **`packages/ui/plugins/vuetify.ts`** возвращает результат **`createVuetify(...)`** — плагин для **`app.use(...)`**. Это **общая для хоста и ремоутов** настройка «дизайн-системы» в одном месте: темы, локаль, иконки, значения по умолчанию для компонентов Vuetify.

Что входит в конфиг:

- темы **light** и **dark** (палитра primary/secondary/surface и др.);
- опционально **`defaultTheme`** / **`defaultAppearance`** в аргументах **`createAppVuetify`**;
- иконки **Tabler** через webfont-классы **`ti ti-…`**;
- локаль **ru** и русские строки для таблиц и итераторов данных;
- defaults для **`VTextField`**, **`VDataTable`**, **`VTabs`** и др.

Хост и ремоут подключают **одну и ту же** функцию из **`ui`**, но у **каждого** экземпляра Vue-приложения свой вызов **`app.use(createAppVuetify({ … }))`** — отдельный экземпляр плагина на приложение, не общий синглтон на вкладку (в отличие от **`core`**). Так внешний вид остаётся единым, при необходимости тему при старте можно задать по-разному.

### Компоненты

Из корня **`ui`** экспортируются общие компоненты интерфейса для хоста и ремоутов; импорт: **`import { Card, … } from 'ui'`**.

В отличие от **`core`**, пакет **`ui`** в конфигурации Module Federation **не** помечен как **`shared`**: он входит в бандл каждого приложения, которое его импортирует. При изменении **`ui`** пересобирайте затронутые приложения.

