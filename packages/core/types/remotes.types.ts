export interface SnackbarIcon {
  name: string
  color: string
}

export interface SnackbarOptions {
  color?: string
  icon?: SnackbarIcon
  timeout?: string | number
  action?: (() => void) | null
  actionText?: string
}

export type RemoteMountProps = {
  remoteBase: string
  remoteSubpath: string
  hostNavigate?: (payload: {
    path: string
    replace?: boolean
  }) => void | Promise<void>
  hostSnackbar?: {
    // Полный вызов как на хосте (`SnackbarOptions` — те же поля, что в сторе)
    showSnackbar: (text: string, options?: SnackbarOptions) => void
    showSuccess: (text: string) => void
    showError: (text: string) => void
    showWarning: (text: string) => void
    showInfo: (text: string) => void
  }
}
