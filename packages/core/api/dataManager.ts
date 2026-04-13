import axios, { type AxiosRequestConfig, type RawAxiosRequestHeaders } from 'axios'
import { getAccessToken } from '../auth/token'

const HttpMethod = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  PATCH: 'PATCH',
  DELETE: 'DELETE'
} as const

type HttpMethod = (typeof HttpMethod)[keyof typeof HttpMethod]

/** `auth` — сервер авторизации; `host` — прикладной API хоста; `remote` — API бандла ремоута. */
export type ApiScope = 'auth' | 'host' | 'remote'

/**
 * Базовые параметры запроса (без метода).
 */
export interface RequestOptions {
  /** URL запроса. Может быть относительным (начинаться с /) и абсолютным (https://...) */
  url: string
  /** Объект с данными запроса. Нужно типизировать? */
  data?: object
  /** Query string (axios `params`); для GET дополнительно сливается с `data`. */
  params?: Record<string, unknown>
  /** Если true, url используется в неизменном виде (без baseUrl текущего scope). */
  isAbsoluteUrl?: boolean
  /** `auth` | `host` | `remote`; иначе — defaultScope (у хоста обычно `host` = прикладной API). */
  scope?: ApiScope
  /** Пользовательские заголовки запроса */
  headers?: RawAxiosRequestHeaders
  /** Тип ответа (например 'blob' для файлов) */
  responseType?: AxiosRequestConfig['responseType']
  /** Cookie-сессия (например refresh на том же origin). */
  withCredentials?: boolean
}

/**
 * Полные параметры запроса (базовые опции + метод).
 */
export interface RequestParams extends RequestOptions {
  /** HTTP-метод запроса */
  method: HttpMethod
}

/**
 * Объект, возвращаемый всеми методами запросов класса DataManager
 */
export interface RequestResult<T> {
  /** успешно ли выполнен запрос */
  success: boolean
  /** данные, полученные при выполнении запроса */
  data: T
  /** Текст ошибки — если сервер/сеть не вернули, поля может не быть. */
  errMsg?: string
  /** Метаданные (пагинация и т.п.) — только если сервер прислал. */
  meta?: object // todo: типизировать
}

function normalizeOrigin(url: string): string {
  return String(url ?? '').trim().replace(/\/+$/, '')
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// todo: если ошибка 422 - брать текст из результата запроса? утрясти с Женей
function messageFromErrorBody(body: unknown): string {
  if (!isPlainObject(body)) return 'Неизвестная ошибка'
  const msg = body.message
  if (typeof msg === 'string' && msg.length > 0) return msg
  const fromFields = Object.values(body).filter((v): v is string => typeof v === 'string')
  if (fromFields.length > 0) return fromFields.join('. ')
  return 'Неизвестная ошибка'
}

/**
 * Успешный ответ: либо обёртка `{ data, meta? }`, либо тело целиком (массив, сырой объект).
 * `meta` только если сервер прислал объект `meta`.
 */
function payloadFromSuccessBody<T>(axiosData: unknown): { data: T; meta?: object } {
  if (axiosData === undefined || axiosData === null) {
    return { data: {} as T }
  }
  if (!isPlainObject(axiosData)) {
    return { data: axiosData as T }
  }
  const data = 'data' in axiosData ? (axiosData.data as T) : (axiosData as T)
  if ('meta' in axiosData && isPlainObject(axiosData.meta)) {
    return { data, meta: axiosData.meta }
  }
  return { data }
}

/* Класс для работы с API */
class DataManager {
  private authBaseUrl = ''
  private hostBaseUrl = ''
  private remoteBaseUrl = ''
  /** По умолчанию прикладной API хоста (`host`), не auth. */
  private defaultScope: ApiScope = 'host'

  setAuthBaseUrl(url: string): void {
    this.authBaseUrl = normalizeOrigin(url)
  }

  /** База прикладного API приложения-хоста (`VITE_API_URL`). */
  setHostBaseUrl(url: string): void {
    this.hostBaseUrl = normalizeOrigin(url)
  }

  setRemoteBaseUrl(url: string): void {
    this.remoteBaseUrl = normalizeOrigin(url)
  }

  setDefaultScope(scope: ApiScope): void {
    this.defaultScope = scope
  }

  private resolveBaseUrl(scope: ApiScope): string {
    switch (scope) {
      case 'auth':
        return this.authBaseUrl
      case 'host':
        return this.hostBaseUrl
      case 'remote':
        return this.remoteBaseUrl
    }
  }

  private effectiveScope(params: RequestOptions): ApiScope {
    return params.scope ?? this.defaultScope
  }

  /**
   * Общий метод для выполнения запросов к API
   */
  async request<T = unknown>(params: RequestParams): Promise<RequestResult<T>> {
    const {
      method,
      url,
      data,
      params: queryParams,
      isAbsoluteUrl = false,
      headers = {},
      withCredentials = false,
      ...rest
    } = params

    const scope = this.effectiveScope(params)

    const result: RequestResult<T> = {
      success: false,
      data: {} as T
    }

    const token = getAccessToken()
    const reqHeaders: Record<string, string> = {
      ...(headers as Record<string, string>)
    }
    if (token) {
      reqHeaders.Authorization = `Bearer ${token}`
    }

    const reqConfig: AxiosRequestConfig = {
      method,
      url,
      headers: reqHeaders,
      // все сетевые ошибки обрабатываются внутри DataManager
      validateStatus: () => true,
      withCredentials,
      ...rest
    }

    // todo: проверять на формат строки; если есть http/https, или вообще валидный урл - то baseUrl не применять
    // todo: нужно как-то разделять запросы к КУС-серверу (/user-data) и к api сервиса (/api/....)
    if (!isAbsoluteUrl) {
      reqConfig.baseURL = this.resolveBaseUrl(scope)
    }

    if (method === HttpMethod.GET) {
      const getQuery =
        typeof data === 'object' && data !== null && !Array.isArray(data)
          ? (data as Record<string, unknown>)
          : {}
      reqConfig.params = { ...getQuery, ...(queryParams ?? {}) }
    } else {
      reqConfig.data = data
      reqConfig.params = queryParams
    }

    try {
      const axiosRes = await axios(reqConfig)
      const raw = axiosRes.data

      if (axiosRes.status >= 400) {
        result.errMsg = messageFromErrorBody(raw)
        return result
      }

      result.success = true
      const { data, meta } = payloadFromSuccessBody<T>(raw)
      result.data = data
      if (meta !== undefined) {
        result.meta = meta
      }
    } catch {
      // todo: сделать вывод ошибки, если не переданы доп парамеры (тексты ошибки и успеха?)
      result.errMsg = 'Ошибка выполнения запроса'
    }

    return result
  }

  /**
   * GET-запрос (Обертка для метода request)
   */
  async get<T = unknown>(
    urlOrOpts: string | (RequestOptions & { scope?: ApiScope }),
    opts?: Partial<RequestOptions>
  ): Promise<RequestResult<T>> {
    if (typeof urlOrOpts === 'string') {
      return this.request<T>({ method: HttpMethod.GET, url: urlOrOpts, ...opts })
    }
    return this.request<T>({ method: HttpMethod.GET, ...urlOrOpts })
  }

  /**
   * POST-запрос (Обертка для метода request)
   */
  async post<T = unknown>(
    urlOrOpts: string | (RequestOptions & { scope?: ApiScope }),
    opts?: Partial<RequestOptions> & { data?: object }
  ): Promise<RequestResult<T>> {
    if (typeof urlOrOpts === 'string') {
      return this.request<T>({ method: HttpMethod.POST, url: urlOrOpts, ...opts })
    }
    return this.request<T>({ method: HttpMethod.POST, ...urlOrOpts })
  }

  /**
   * PUT-запрос (Обертка для метода request)
   */
  async put<T = unknown>(
    urlOrOpts: string | (RequestOptions & { scope?: ApiScope }),
    opts?: Partial<RequestOptions> & { data?: object }
  ): Promise<RequestResult<T>> {
    if (typeof urlOrOpts === 'string') {
      return this.request<T>({ method: HttpMethod.PUT, url: urlOrOpts, ...opts })
    }
    return this.request<T>({ method: HttpMethod.PUT, ...urlOrOpts })
  }

  /**
   * PATCH-запрос (Обертка для метода request)
   */
  async patch<T = unknown>(
    urlOrOpts: string | (RequestOptions & { scope?: ApiScope }),
    opts?: Partial<RequestOptions> & { data?: object }
  ): Promise<RequestResult<T>> {
    if (typeof urlOrOpts === 'string') {
      return this.request<T>({ method: HttpMethod.PATCH, url: urlOrOpts, ...opts })
    }
    return this.request<T>({ method: HttpMethod.PATCH, ...urlOrOpts })
  }

  /**
   * DELETE-запрос (Обертка для метода request)
   */
  async delete<T = unknown>(
    urlOrOpts: string | (RequestOptions & { scope?: ApiScope }),
    opts?: Partial<RequestOptions> & { data?: object }
  ): Promise<RequestResult<T>> {
    if (typeof urlOrOpts === 'string') {
      return this.request<T>({ method: HttpMethod.DELETE, url: urlOrOpts, ...opts })
    }
    return this.request<T>({ method: HttpMethod.DELETE, ...urlOrOpts })
  }

  // todo: parametrize filetype
  async getFile({
    url,
    label,
    fileType = 'application/pdf' as const,
    scope
  }: {
    url: string
    label: string
    fileType?: string
    scope?: ApiScope
  }): Promise<{ success: boolean; errMsg?: string }> {
    const response = await this.get<Blob>({
      url,
      responseType: 'blob',
      headers: { 'Cache-Control': 'no-cache' },
      scope
    })

    if (!response.success) {
      return { success: false, errMsg: response.errMsg ?? 'Неизвестная ошибка' }
    }

    // todo: check async save workflow
    try {
      const blob = new Blob([response.data], { type: fileType })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = label
      link.click()
      URL.revokeObjectURL(link.href)
      return { success: true }
    } catch {
      return { success: false, errMsg: 'Ошибка сохранения файла' }
    }
  }

  static get FileTypes() {
    return {
      pdf: 'application/pdf',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    }
  }
}

export const dataManager = new DataManager()
export default dataManager
