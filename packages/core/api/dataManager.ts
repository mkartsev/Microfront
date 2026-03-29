import type { AxiosRequestConfig, RawAxiosRequestHeaders } from 'axios'
import axios from 'axios'
import type { MaybeRef } from 'vue'
import { unref } from 'vue'
import { EnvType } from '@/constants/shared'

/**
 * Контракт стора для DataManager (инверсия зависимостей: класс зависит от абстракции).
 * Передаётся через DataManager.configure(store) при инициализации приложения.
 */
export interface DataManagerStore {
  /** URL API текущей системы (может быть ref). */
  currentSystemApiUrl: MaybeRef<string>
  showError: (message: string) => void
}

/* Класс для работы с API */
class DataManager {
  static #instance: DataManager
  static #store: DataManagerStore | null = null

  /**
   * Токен доступа после успешной авторизации
   */
  accessToken: string | undefined

  /**
   * Данные пользователя портала (user_id / ldap) из /user-data.
   * Используются для получения токенов конкретных систем.
   */
  portalUser: { id: number; guid: string } | null = null

  private readonly store: DataManagerStore

  /**
   * Конструктор приватный; экземпляр создаётся через instance после configure(store).
   */
  private constructor(store: DataManagerStore) {
    this.store = store
  }

  /**
   * Настраивает стор (обязательно вызвать при инициализации приложения, до первого использования DataManager).
   */
  public static configure(store: DataManagerStore): void {
    if (DataManager.#instance) {
      console.warn('DataManager.configure: instance already created, store not updated')
    }
    DataManager.#store = store
  }

  public static get instance(): DataManager {
    if (!DataManager.#instance) {
      if (!DataManager.#store) {
        throw new Error('DataManager.configure(store) must be called before first use')
      }
      DataManager.#instance = new DataManager(DataManager.#store)
    }
    return DataManager.#instance
  }

  /**
   * Базовый URL API текущей системы (из внедрённого стора).
   */
  get baseUrl(): string | undefined {
    return unref(this.store.currentSystemApiUrl) || undefined
  }

  /**
   * Авторизация пользователя в User Service
   */
  async userAuth(): Promise<AuthData> {
    const { showError } = this.store

    let authData: AuthData = {
      success: false,
      roles: [],
      user: {},
    }

    let user: { id: number | null; guid: string | null } = {
      id: null,
      guid: null,
    }

    const isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'

    // 1. Для dev/stage можно задать user_id и user_guid через query-параметры
    if ([EnvType.development, EnvType.stage].includes(import.meta.env.MODE as 'development' | 'stage')) {
      if (document.location.search !== '') {
        const searchParams = new URLSearchParams(document.location.search)
        const userId = Number.parseInt(searchParams.get('user_id') || '') || 0
        const userGuid = searchParams.get('user_guid') || ''
        const guidRegexp = /^[0-9a-z]{32}$/gi

        if (userId && guidRegexp.test(userGuid)) {
          user = { id: userId, guid: userGuid }
        } else if (isLocalHost) {
          alert('Введите параметры авторизации!')
        }
      }
    }

    // 2. Если в итоге user не определён
    if (!user.id || !user.guid) {
      // Локальная разработка: к /user-data нет доступа, используем только query-параметры
      if (isLocalHost) {
        showError('Не удалось получить параметры пользователя. Укажите данные пользователя в строке запроса.')
        return authData
      }

      // Серверные окружения: ожидаем, что /user-data уже был вызван через getUserSession,
      // и portalUser заполнен заранее.
      if (this.portalUser?.id && this.portalUser?.guid) {
        user = {
          id: this.portalUser.id,
          guid: this.portalUser.guid,
        }
      } else {
        showError('Не удалось получить данные пользователя портала. Обновите страницу.')
        return authData
      }
    }

    let authUrl = `/api/eksmo-passport/user/auth/${user.id}`

    // TODO: убрать, когда для систем будет новая версия api
    const useLegacyAuth = [
      import.meta.env.VITE_API_AUDIO_ARCHIVE,
      import.meta.env.VITE_API_AUDIO_ARCHIVE_AST,
      import.meta.env.VITE_API_PAPER_CALC,
    ].includes(this.baseUrl)

    if (useLegacyAuth) {
      authUrl = `/api/user/auth/${user.id}`
    }

    const res = await this.get({
      url: authUrl,
      data: { ldap: user.guid },
    })

    if (res.success) {
      this.accessToken = (res.data as { token: string }).token

      authData = {
        success: res.success,
        roles: (res.data as { roles: string[] }).roles,
        user: (res.data as { user: object }).user,
      }
    } else {
      showError(res.errMsg)
    }

    return authData
  }

  /**
   * Получение данных сессии пользователя с текущего домена (/user-data).
   * Вызывает /user-data, сохраняет portalUser, возвращает { success, data }.
   */
  async getUserSession(): Promise<{ success: boolean; data: UserDataResponse | null }> {
    const { showError } = this.store

    const res = await this.get<UserDataResponse>({
      url: '/user-data',
      isAbsoluteUrl: true,
    })

    if (!res.success) {
      showError('Не удалось получить данные сессии. Пройдите авторизацию на портале')
      return {
        success: false,
        data: null,
      }
    }

    this.portalUser = {
      id: res.data.bitrix_id,
      guid: res.data.ldap,
    }

    return {
      success: true,
      data: res.data,
    }
  }

  /**
   * GET-запрос (Обертка для метода request)
   */
  async get<T = unknown>(params: RequestOptions) {
    return this.request<T>({ method: HttpMethod.GET, ...params })
  }

  /**
   * POST-запрос (Обертка для метода request)
   */
  async post<T = unknown>(params: RequestOptions) {
    return this.request<T>({ method: HttpMethod.POST, ...params })
  }

  /**
   * PUT-запрос (Обертка для метода request)
   */
  async put<T = unknown>(params: RequestOptions) {
    return this.request<T>({ method: HttpMethod.PUT, ...params })
  }

  /**
   * PATCH-запрос (Обертка для метода request)
   */
  async patch<T = unknown>(params: RequestOptions) {
    return this.request<T>({ method: HttpMethod.PATCH, ...params })
  }

  /**
   * DELETE-запрос (Обертка для метода request)
   */
  async delete<T = unknown>(params: RequestOptions) {
    return this.request<T>({ method: HttpMethod.DELETE, ...params })
  }

  async getFile({ url, label, fileType = 'application/pdf' }: { url: string, label: string, fileType: string }) { // todo: parametrize filetype
    const result = {
      success: false,
      errMsg: '',
    }

    const response = await this.get<Blob>({
      url,
      responseType: 'blob',
      headers: {
        'Cache-Control': 'no-cache',
      },
    })

    if (response.success) {
      try {
        const blob = new Blob([response.data], { type: fileType })
        const link = document.createElement('a')
        link.href = URL.createObjectURL(blob)
        link.download = label
        link.click()
        URL.revokeObjectURL(link.href)

        result.success = true
      } catch (error) {
        console.error(error)
        result.errMsg = 'Ошибка сохранения файла'
      }
    } else {
      result.errMsg = response.errMsg
    }

    // todo: check async save workflow
    return result
  }

  /**
   * Общий метод для выполнения запросов к API
   */
  async request<T = unknown>(params: RequestParams) {
    const { method, url, data, isAbsoluteUrl = false, headers = {}, ...restParams } = params

    const result: RequestResult<T> = {
      success: false,
      errMsg: '',
      data: {} as T,
      meta: {},
    }

    const reqConfig: AxiosRequestConfig = {
      method,
      url,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        ...headers,
      },
      validateStatus: () => {
        // все сетевые ошибки обрабатываются внутри DataManager
        return true
      },
      ...restParams,
    }

    // todo: проверять на формат строки; если есть http/https, или вообще валидный урл - то baseUrl не применять
    // todo: нужно как-то разделять запросы к КУС-серверу (/user-data) и к api сервиса (/api/....)
    !isAbsoluteUrl && (reqConfig.baseURL = this.baseUrl)
    method === HttpMethod.GET ? reqConfig.params = data : reqConfig.data = data

    // todo: если ошибка 422 - брать текст из результата запроса? утрясти с Женей
    try {
      const axiosRes = await axios(reqConfig)

      if (axiosRes.status >= 400) {
        console.log(axiosRes)

        result.errMsg = axiosRes?.data?.message ||
          (typeof axiosRes?.data === 'object' && Object.values(axiosRes?.data)?.join('. '))||
          'Неизвестная ошибка'
      } else {
        result.success = true
        result.data = axiosRes.data?.data || axiosRes.data
        result.meta = axiosRes?.data.meta
      }
    } catch (e) {
      // todo: сделать вывод ошибки, если не переданы доп парамеры (тексты ошибки и успеха?)
      result.errMsg = 'Ошибка выполнения запроса'
    }

    return result
  }

  static get FileTypes() {
    return {
      pdf: 'application/pdf',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }
  }

}

/**
 * Базовые параметры запроса (без метода).
 */
export interface RequestOptions {
  /** URL запроса. Может быть относительным (начинаться с /) и абсолютным (https://...) */
  url: string

  /** Объект с данными запроса. Нужно типизировать? */
  data?: object

  /** Если true, params.url используется в неизменном виде (без baseUrl) */
  isAbsoluteUrl?: boolean

  /** Пользовательские заголовки запроса */
  headers?: RawAxiosRequestHeaders

  /** Тип ответа (например 'blob' для файлов) */
  responseType?: AxiosRequestConfig['responseType']
}

/**
 * Полные параметры запроса (базовые опции + метод).
 */
export interface RequestParams extends RequestOptions {
  /** HTTP-метод запроса */
  method: HttpMethod
}

/**
 * Ответ /user-data (данные сессии пользователя портала)
 */
export interface UserDataResponse {
  bitrix_id: number
  ldap: string
  [key: string]: unknown
}

/**
 * Объект, возвращаемый всеми методами запросов класса DataManager
 */
export interface RequestResult<T> {
  /** успешно ли выполнен запрос */
  success: boolean

  /** текст ошибки, если она произошла */
  errMsg: string

  /** данные, полученные при выполнении запроса */
  data: T

  /** метаданные (к примеру для пагинации), полученные при выполнении запроса */
  meta: object // todo: типизировать
}

export interface AuthData {
  /** Успешна ли авторизация */
  success: boolean

  /** Роли пользователя в системе */
  roles: string[]

  /** Данные пользователя */
  user: object // todo: типизировать
}

const HttpMethod = {
  GET: 'GET',
  POST: 'POST',
  PUT: 'PUT',
  PATCH: 'PATCH',
  PURGE: 'PURGE',
  DELETE: 'DELETE',
} as const

type HttpMethod = (typeof HttpMethod)[keyof typeof HttpMethod]

export default DataManager
