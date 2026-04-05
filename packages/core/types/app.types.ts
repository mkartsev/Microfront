/** Запись `apps` в `apps.manifest.json` (совпадает с JSON без вычисляемых полей). */
export interface AppConfig {
  id: string
  name: string
  path: string
  port: number
}

export interface AppsManifest {
  apps: AppConfig[]
}