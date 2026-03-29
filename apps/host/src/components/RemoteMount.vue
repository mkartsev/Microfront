<script setup lang="ts">
import {
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch
} from 'vue'
import { useRouter } from 'vue-router'
import { normalizeSubpath } from 'core/navigation'
import { loadRemoteEntry } from 'virtual:mf-remotes'
import { useShellStore } from '@/stores/shell.store'

type RemoteEntryModule = {
  mount: (
    container: HTMLElement,
    props: RemoteMountPayload
  ) => void | Promise<void>
  update?: (props: RemoteMountPayload) => void | Promise<void>
  unmount?: () => void
}

type RemoteMountPayload = {
  appBase: string
  subpath: string
  hostNavigate?: (payload: {
    path: string
    replace?: boolean
  }) => void | Promise<void>
}

const props = defineProps<{
  appId: string
  appEntry: string
  appBase: string
  subpath: string
}>()

const hostRouter = useRouter()
const shell = useShellStore()
const error = ref('')
const container = ref<HTMLElement | null>(null)
const remoteModule = shallowRef<RemoteEntryModule | null>(null)
let activeShellTicket: number | null = null

async function hostNavigate(payload: { path: string; replace?: boolean }) {
  const sub = normalizeSubpath(payload.path)
  const base = props.appBase.replace(/\/$/, '') || '/'
  const full = sub === '/' ? base : `${base}${sub}`
  if (payload.replace) await hostRouter.replace(full)
  else await hostRouter.push(full)
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function loadRemoteWithRetry(appId: string) {
  try {
    return await loadRemoteEntry(appId)
  } catch {
    await sleep(250)
    return loadRemoteEntry(appId)
  }
}

async function doMount() {
  if (!container.value) return

  error.value = ''
  const ticket = shell.start(`Загружаем ${props.appId}...`)
  activeShellTicket = ticket

  try {
    if (!remoteModule.value) {
      shell.setMessage('Подключаем модуль remotes...', ticket)
      const mod = await loadRemoteWithRetry(props.appId)
      remoteModule.value =
        (mod as { default?: RemoteEntryModule }).default ??
        (mod as RemoteEntryModule)
    }

    shell.setMessage('Запускаем удаленный интерфейс...', ticket)
    await remoteModule.value.mount(container.value, {
      appBase: props.appBase,
      subpath: props.subpath,
      hostNavigate
    })
  } catch (e) {
    error.value = e instanceof Error ? e.message : String(e)
  } finally {
    await shell.stop(ticket)
    if (activeShellTicket === ticket) {
      activeShellTicket = null
    }
  }
}

async function doUpdate() {
  if (!remoteModule.value?.update) return
  try {
    await remoteModule.value.update({
      appBase: props.appBase,
      subpath: props.subpath,
      hostNavigate
    })
  } catch {
    // Не прерываем UI при ошибке обновления ремоута.
  }
}

function doUnmount() {
  try {
    remoteModule.value?.unmount?.()
  } catch {
    // Игнорируем ошибки размонтирования ремоута.
  }
}

async function retryMount() {
  doUnmount()
  remoteModule.value = null
  await doMount()
}

watch(
  [() => props.appId, () => props.appEntry, () => props.appBase],
  async () => {
    doUnmount()
    remoteModule.value = null
    await doMount()
  }
)

watch(
  () => props.subpath,
  async () => {
    await nextTick()
    void doUpdate()
  }
)

onMounted(() => {
  void doMount()
})

onBeforeUnmount(() => {
  if (activeShellTicket) {
    void shell.stop(activeShellTicket)
    activeShellTicket = null
  }
  doUnmount()
})
</script>

<template>
  <v-main>
    <div v-if="error" class="d-flex w-100 h-100 align-center justify-center">
      <v-card
        color="error"
        variant="tonal"
        elevation="1"
        class="w-33 ms-auto me-auto"
      >
        <v-card-title
          >Не удалось загрузить приложение {{ props.appId }}</v-card-title
        >
        <v-card-text>Ошибка: {{ error }}</v-card-text>
        <v-divider />
        <v-card-actions>
          <v-btn variant="tonal" @click="retryMount">Повторить</v-btn>
        </v-card-actions>
      </v-card>
    </div>

    <div v-else ref="container" data-remote />
  </v-main>
</template>
