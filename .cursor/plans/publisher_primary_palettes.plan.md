---
name: Publisher primary palettes
overview: "applyPublisherPalette в ui. Тема: light | dark | system (prefers-color-scheme), персист в LS с ключом по user id. Залогинен: appearance effective = pref ?? user.publisher. Logout: рантайм light + eksmo; login: гидратация из LS по id. Хост + ремоут + UserMenu."
todos:
  - id: ui-publisher-registry
    content: "ui: реестр publisher → цвета + applyPublisherPalette(theme, publisher?)"
    status: pending
  - id: theme-system-and-ls
    content: "Тема: опция system + matchMedia; эффективная light/dark; LS microfront:theme:<userId>"
    status: pending
  - id: host-wire
    content: "Хост: login — гидратация LS по user id; logout — рантайм light+eksmo; watch publisher + theme"
    status: pending
  - id: remote-wire
    content: "Ремоут entry: та же логика сессия vs гость + applyPublisherPalette"
    status: pending
  - id: user-appearance-menu
    content: "UserMenu: тема (вкл. как в системе) + радио appearance; при логине effective publisher = pref ?? user.publisher"
    status: pending
isProject: false
---

# Палитра по publisher

## Light / dark / система

- Режим выбора темы: `**light**`, `**dark**`, `**system**`.
- `**system**`: если доступен `prefers-color-scheme` (`[matchMedia('(prefers-color-scheme: dark)')](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)`), эффективная тема для Vuetify — `dark` при `matches === true`, иначе `light`; подписаться на `change`, чтобы переключаться при смене настроек ОС/браузера.
- Если медиазапрос недоступен (редко), трактовать как `light` или зафиксировать в реализации один безопасный fallback.

## Персист темы в localStorage (по id пользователя)

- **Сохранять и читать** выбор темы (`light` | `dark` | `system`) в LS с **префиксом / суффиксом id пользователя**, например `microfront:theme:<userId>` (конкретный шаблон ключа — в коде единообразно с [ui.store](apps/host/src/stores/ui.store.ts)).
- Писать в такой ключ только при **изменении** пользователем и при наличии **сессии** (известен `user.id` или стабильный идентификатор из core).
- **После логина** — прочитать ключ для текущего `userId`, применить режим и вычисленную эффективную light/dark.
- **После logout** — в рантайме показывать дефолты (`light` + eksmo), **не** подставлять сохранённую тему из LS; сами ключи **не удалять** (как для appearance).

## Primary / appearance

- Одна функция `**applyPublisherPalette(theme, publisher?)`** в [packages/ui](packages/ui): реестр publisher → цвета для light и dark, патч только `themes.light` / `themes.dark`.
- **Залогинен:** эффективный publisher — `publisherAppearance ?? user?.publisher`.
- **UserMenu** ([UserMenu.vue](apps/host/src/components/UserMenu.vue)): выбор темы (включая «как в системе») + радио appearance; опция «как в профиле» для палитры — `publisherAppearance = null`.
- **Appearance** в LS: по тому же принципу, что и тема — ключ с **id пользователя** (например `microfront:appearance:<userId>`), чтобы настройки не смешивались между аккаунтами на одном браузере.

## Рантайм-дефолты (гость / сразу после logout)

- **Эффективная тема:** `light` (режим `system` в гостевом UI не применяем из LS — только дефолт light, либо отдельно зафиксировать: гость = `light` без подписки на system — в реализации минимально: гость = фиксированный `light`).
- **Appearance:** `eksmo` для `applyPublisherPalette`.
- Без очистки LS при выходе.

## Персист, логин, logout

- **После логина** — прочитать LS по `**userId`** (тема + appearance), применить к store и Vuetify.
- **После logout** — рантайм `light` + `eksmo`; значения в LS по ключам пользователей не трогать.

## Хост и ремоут

- **Хост:** гидратация по login; logout — рантайм-дефолты; `watch` на пользователя, эффективную light/dark (в т.ч. от `system`), палитру.
- **Ремоут:** [apps/remote/src/entry.ts](apps/remote/src/entry.ts) — согласованно с сессией и гостевым режимом.

## Файлы

- [packages/ui](packages/ui) — реестр + `applyPublisherPalette`.
- [apps/host/src/stores/ui.store.ts](apps/host/src/stores/ui.store.ts) — режим темы, ключи LS с `userId`, подписка на `prefers-color-scheme` при режиме `system`.
- [apps/host](apps/host) — UserMenu.
- [apps/remote/src/entry.ts](apps/remote/src/entry.ts).

