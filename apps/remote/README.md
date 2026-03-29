# `remote` (embedded MF app)

Пример микрофронта: [vite.config.ts](./vite.config.ts), порт и `path` из [apps.manifest.json](../../apps.manifest.json).

**Локальный dev** (без host): `yarn workspace remote dev` → обычно [http://localhost:3001](http://localhost:3001) с редиректом на префикс из манифеста (`/remote/…`).

**Через host**: `yarn dev` в корне репозитория, затем в shell открыть маршрут приложения (например `/remote/`).
