export interface AppConfig {
  id: string
  name: string
  path: string
  /** Порт dev-сервера ремоута в монорепе. */
  port: number
  /**
   * Явный URL `remoteEntry.js` (стейдж/prod и т.д.).
   * Если не задан, хост и federation используют `http://localhost:{port}/remoteEntry.js`.
   */
  entry?: string
}

/** Запись манифеста с уже разрешённым `entry` (как в virtual:mf-remotes на хосте). */
export type ResolvedAppConfig = AppConfig & { entry: string }
