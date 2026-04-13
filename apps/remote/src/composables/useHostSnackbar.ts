import { shallowRef } from 'vue'
import type { RemoteMountProps, SnackbarOptions } from 'core/types'

type HostSnackbarFromMount = NonNullable<RemoteMountProps['hostSnackbar']>

const noop = () => {}
const noopSnackbar = (_text: string, _options?: SnackbarOptions) => {}

const fallback: HostSnackbarFromMount = {
  showSnackbar: noopSnackbar,
  showSuccess: noop,
  showError: noop,
  showWarning: noop,
  showInfo: noop
}

const api = shallowRef<HostSnackbarFromMount>({ ...fallback })

export function setHostSnackbar(next?: HostSnackbarFromMount) {
  api.value = next ? { ...next } : { ...fallback }
}

export function useHostSnackbar(): HostSnackbarFromMount {
  return api.value
}
