import { setupWorker, type SetupWorker } from 'msw/browser'
import type { RequestHandler } from './msw'
import { handlers as coreHandlers } from './handlers'

type UnhandledMode = 'bypass' | 'warn' | 'error'

type MockRuntimeState = {
  worker: SetupWorker
  started: boolean
  handlersByScope: Map<string, RequestHandler[]>
}

type MockApiGlobal = Window & {
  __MICROFRONT_MSW_STATE__?: MockRuntimeState
}

type EnsureOptions = {
  quiet?: boolean
  onUnhandledRequest?: UnhandledMode
}

function getState(): MockRuntimeState {
  const w = window as MockApiGlobal
  if (!w.__MICROFRONT_MSW_STATE__) {
    w.__MICROFRONT_MSW_STATE__ = {
      worker: setupWorker(...coreHandlers),
      started: false,
      handlersByScope: new Map<string, RequestHandler[]>()
    }
  }
  return w.__MICROFRONT_MSW_STATE__
}

function collectHandlers(state: MockRuntimeState): RequestHandler[] {
  const scopedHandlers = Array.from(state.handlersByScope.values()).flat()
  return [...coreHandlers, ...scopedHandlers]
}

export const worker = getState().worker

export async function ensureMockWorkerStarted(options: EnsureOptions = {}) {
  if (!import.meta.env.DEV) return null
  const state = getState()
  if (!state.started) {
    await state.worker.start({
      onUnhandledRequest: options.onUnhandledRequest ?? 'bypass',
      quiet: options.quiet ?? true,
      serviceWorker: { url: '/mockServiceWorker.js' }
    })
    state.started = true
  }
  state.worker.resetHandlers(...collectHandlers(state))
  return state.worker
}

export function registerMockHandlers(scope: string, handlers: RequestHandler[]) {
  if (!import.meta.env.DEV) return
  const state = getState()
  state.handlersByScope.set(scope, handlers)
  if (state.started) {
    state.worker.resetHandlers(...collectHandlers(state))
  }
}

export function unregisterMockHandlers(scope: string) {
  if (!import.meta.env.DEV) return
  const state = getState()
  if (!state.handlersByScope.has(scope)) return
  state.handlersByScope.delete(scope)
  if (state.started) {
    state.worker.resetHandlers(...collectHandlers(state))
  }
}
