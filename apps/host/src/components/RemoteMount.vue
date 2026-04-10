<script setup lang="ts">
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  watch
} from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute, useRouter } from 'vue-router'
import { useTheme } from 'vuetify'
import { loadRemote } from '@module-federation/runtime'
import type { RemoteMountProps } from 'core/types'
import { normalizeSubpath } from 'core/navigation'
import { syncCurrentRemote } from 'core/remotes'
import { useAppStore } from '@/stores/app.store'
import { useUiStore } from '@/stores/ui.store'

type RemoteEntryModule = {
  mount: (
    container: HTMLElement,
    props: RemoteMountProps
  ) => void | Promise<void>
  update?: (props: RemoteMountProps) => void | Promise<void>
  unmount?: () => void
}

const props = defineProps<{
  remoteId: string
  remoteBase: string
  remoteSubpath: string
}>()

const router = useRouter()
const route = useRoute()


const hostTheme = useTheme()
const hostThemeName = computed(() => hostTheme.global.name.value)

const uiStore = useUiStore()
const appStore = useAppStore()
const { loading } = storeToRefs(uiStore)
const container = ref<HTMLElement | null>(null)
const remoteModule = shallowRef<RemoteEntryModule | null>(null)

async function hostNavigate(payload: { path: string; replace?: boolean }) {
  const sub = normalizeSubpath(payload.path)
  const base = props.remoteBase.replace(/\/$/, '') || '/'
  const full = sub === '/' ? base : `${base}${sub}`
  if (payload.replace) await router.replace(full)
  else await router.push(full)
}

async function doMount(resetModule: boolean) {
  if (!container.value || loading.value) return
  loading.value = true

  try {
    if (resetModule) {
      doUnmount()
      remoteModule.value = null
    }

    if (!remoteModule.value) {
      const mod = await loadRemote<unknown>(`${props.remoteId}/entry`)
      remoteModule.value =
        (mod as { default?: RemoteEntryModule }).default ??
        (mod as RemoteEntryModule)
    }

    const mountEl = container.value
    if (!mountEl || !remoteModule.value) return

    // при монтировании ремоута передаем ему в пропсы функции показа уведомлений от стора хоста
    // так что вызов на ремоуте будет выглядет так:
    // import { useHostSnackbar } from '@/composables/useHostSnackbar'
    // const { showSuccess } = useHostSnackbar()
    // showSuccess('Успешно')
    await remoteModule.value.mount(mountEl, {
      remoteBase: props.remoteBase,
      remoteSubpath: props.remoteSubpath,
      hostNavigate,
      hostSnackbar: {
        showSnackbar: appStore.showSnackbar,
        showSuccess: appStore.showSuccess,
        showError: appStore.showError,
        showWarning: appStore.showWarning,
        showInfo: appStore.showInfo
      }
    })
  } catch (e) {
    console.error(`[RemoteMount] Не удалось загрузить приложение "${props.remoteId}"`, e)
  } finally {
    loading.value = false
  }
}

async function doUpdate() {
  if (!remoteModule.value?.update) return
  try {
    await remoteModule.value.update({
      remoteBase: props.remoteBase,
      remoteSubpath: props.remoteSubpath,
      hostNavigate,
      hostSnackbar: {
        showSnackbar: appStore.showSnackbar,
        showSuccess: appStore.showSuccess,
        showError: appStore.showError,
        showWarning: appStore.showWarning,
        showInfo: appStore.showInfo
      }
    })
  } catch {
    // ignore update errors
  }
}

function doUnmount() {
  try {
    remoteModule.value?.unmount?.()
  } catch {
    // ignore unmount errors
  }
}

watch(
  () => route.fullPath,
  () => {
    syncCurrentRemote(route.path, route.fullPath)
  },
  { immediate: true }
)

watch([() => props.remoteId, () => props.remoteBase], () => {
  void doMount(true)
})

watch(
  () => props.remoteSubpath,
  () => {
    void doUpdate()
  }
)

watch(
  hostThemeName,
  () => {
    void doUpdate()
  },
  { flush: 'post' }
)

onMounted(() => {
  void doMount(true)
})

onBeforeUnmount(() => {
  loading.value = false
  doUnmount()
  const { path, fullPath } = router.currentRoute.value
  syncCurrentRemote(path, fullPath)
})
</script>

<template>
  <div
    ref="container"
    :data-remote="props.remoteId"
    :data-theme="hostThemeName"
  />

  <v-fade-transition leave-absolute>
    <div
      v-if="loading"
      key="remote-loader"
      class="d-flex align-center justify-center position-fixed top-0 left-0 w-100 h-100 bg-background z-1"
    >
      <v-progress-circular color="primary" indeterminate size="40" />
    </div>
  </v-fade-transition>
</template>

<style scoped>

</style>
