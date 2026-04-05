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
import { useRouter } from 'vue-router'
import { useTheme } from 'vuetify'
import { loadRemote } from '@module-federation/runtime'
import { normalizeSubpath } from 'core/navigation'
import { useUiStore } from '@/stores/ui.store'

type RemoteEntryModule = {
  mount: (
    container: HTMLElement,
    props: RemoteMountPayload
  ) => void | Promise<void>
  update?: (props: RemoteMountPayload) => void | Promise<void>
  unmount?: () => void
}

type RemoteMountPayload = {
  remoteBase: string
  remoteSubpath: string
  hostNavigate?: (payload: {
    path: string
    replace?: boolean
  }) => void | Promise<void>
}

const props = defineProps<{
  remoteId: string
  remoteBase: string
  remoteSubpath: string
}>()

const router = useRouter()
const hostTheme = useTheme()
const hostThemeName = computed(() => hostTheme.global.name.value)

const uiStore = useUiStore()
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

async function mountRemote(resetModule: boolean) {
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

    await remoteModule.value.mount(container.value, {
      remoteBase: props.remoteBase,
      remoteSubpath: props.remoteSubpath,
      hostNavigate
    })
  } catch (e) {
    console.error(`[RemoteMount] Failed to mount remote "${props.remoteId}"`, e)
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
      hostNavigate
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

watch([() => props.remoteId, () => props.remoteBase], () => {
  void mountRemote(true)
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
  void mountRemote(true)
})

onBeforeUnmount(() => {
  loading.value = false
  doUnmount()
})
</script>

<template>
  <div
    ref="container"
    data-remote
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
