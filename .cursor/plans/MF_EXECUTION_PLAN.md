# Microfront Execution Plan

Документ для поэтапного выполнения архитектурных улучшений в репозитории.  
Статус: рабочий план

## 1. Зафиксированные решения

**Слой API**

- [x] **`dataManager` — базовый слой ядра** для исходящего HTTP: auth и прикладной код опираются на него, а не наоборот. Синглтон **создаётся при первой загрузке модуля** [`core/api`](packages/core/api) (первый `import` default export): отдельной «ленивой» фабрики не требуется, если только не нужна отложенная инициализация axios по соображениям тестов. В bootstrap хоста/ремоута порядок такой: **подключить `core/api` рано** (вместе с установкой баз через `setHostBaseUrl` / `setRemoteBaseUrl`), затем остальное (`refreshSession`, роутер и т.д.), чтобы любой последующий код мог вызывать `dataManager` без гонок.
- [x] Единый слой [`packages/core/api`](packages/core/api): **default export** `dataManager`; хост и ремоуты ходят в бэкенд **только через него** (без `fetch` в прикладном коде). Пакет `core` в shared MF ⇒ **один модуль и один экземпляр клиента** на вкладку; отдельно помечать DataManager в Federation не нужно.
- [x] Ответы: **`{ success, data, errMsg, meta? }`**; ошибки не прячем — UI сам показывает текст. **`DataManagerStore` нет**; токен в заголовок берётся из **`getAccessToken()`**, импортируемого из **листового** модуля (см. § «Зависимости и auth»), не через конфиг менеджера.
- [x] **Без Vue** в модуле API: нет `ref`/`unref`; базы — обычные **строковые поля** на инстансе (`setHostBaseUrl` / `setRemoteBaseUrl` или одна пара сеттеров). **Proxy не нужен.**

**Базы URL и `scope`**

- [x] Два независимых origin внутри менеджера (**host** / **remote**), задаются в `main` хоста и в `entry` ремоута, не в каждом компоненте. На экране **один активный ремоут** и одна remote-база; несколько ремоутов с разными API — вне P0.
- [x] Каждый запрос задаёт `baseURL` через опцию **`scope: 'host' | 'remote'`**, пер-запросный override или правило по умолчанию. **Дефолт без опции:** контекст хоста → `host`, встроенный и standalone ремоут → `remote`; явный `scope` важнее. Реализация склейки — только в [`dataManager`](packages/core/api/dataManager.ts) (при желании axios request-interceptor).
- [x] Режим **абсолютного URL** (аналог `isAbsoluteUrl` / полный URL) — для чужих origin и портала; в контракте менеджера.

**Зависимости и auth**

- [x] **`axios`** — явная зависимость в [`packages/core/package.json`](packages/core/package.json).
- [x] **Запросы авторизации** (login, refresh, `/api/me`, logout и др.) выполняются **через `dataManager`** (как правило `scope: 'host'` и база из `VITE_AUTH_BASE_URL` / согласованного origin), а не через отдельный `fetch` в [`core/api/index.ts`](packages/core/api/index.ts). Старый `api()` на `fetch` в auth — **убрать** после миграции; единый транспорт и единая логика заголовков/401.
- [x] **Цикл `auth` ↔ `api` не допускается.** Направление зависимостей: **листовой модуль** (например `auth/token.ts` или эквивалент) хранит ref токена и экспортирует **`getAccessToken()`** без импорта `core/api`. **[`dataManager`](packages/core/api/dataManager.ts)** импортирует **только** этот лист; **не** импортирует [`auth/index.ts`](packages/core/auth/index.ts). Фасад [`auth/index.ts`](packages/core/auth/index.ts) импортирует **`dataManager`** для HTTP и при необходимости реэкспортирует сессию из листа. Итог: `token` ← `dataManager` ← `auth/index` (лист не тянет `dataManager`).

**Пример**

```ts
import dataManager from 'core/api'

const response = await dataManager.get('/api/some-url')
if (response.success) {
  const data = response.data
} else {
  showError('Понятный текст для человека' + response.errMsg)
}
```

Именованные экспорты из `core/api` — по необходимости (типы и т.д.). Отдельный `configure` из старого стора **не используем**.

## 2. Критерии готовности P0

- [ ] Один HTTP-клиент: и прикладной код, и **auth** ходят через `dataManager`; отдельный `fetch`-`api()` для сессии не остаётся (или удалён после миграции).
- [ ] Нет `DataManagerStore`; контракт ответа с `success`/`errMsg`; при необходимости `meta`.
- [ ] Два origin (host/remote), выбор по `scope` и дефолты из §1; `dataManager` без импорта `vue`; `axios` в `dependencies` у `core`.
- [ ] Обращения к API ремоутов через [`core/api`](packages/core/api): default export, документация ([`README.md`](../../README.md), env) и vite shared согласованы.

### P1 (после P0)

- [ ] Единое поведение **401 → refresh → retry** в слое `dataManager` (интерсептор axios), согласованное с вызовами auth через тот же клиент.

## 3. Риски и контроль

- Миграция клиента: интеграция `login → remote API → 401 → refresh → retry` (см. также P1).
- Breaking changes в старом API DataManager: список изменений / адаптер на переход.
- Версии контракта remote lifecycle: версия в контракте и проверка в CI.
- Циклический импорт `auth` ↔ `api` — снят разделением **листового token-модуля** и направлением зависимостей из §1; контроль: граф импортов без цикла (`madge` / ручной обзор).

## 4. Гигиена

- Не коммитить дубликаты вроде `dataManager backup.ts` — только актуальный [`dataManager.ts`](packages/core/api/dataManager.ts).
