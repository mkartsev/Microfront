export interface EmbeddedRouteProps {
  /** База на host (`/remote` и т.д.), прокидывается в корень embedded-приложения. */
  appBase?: string
  /** Внутренний путь относительно `appBase` (из host router). */
  subpath?: string
}
