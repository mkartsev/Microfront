import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { getRemoteByPath } from 'core/navigation'
import { REMOTES } from 'virtual:mf-remotes'

export { getRemoteByPath } from 'core/navigation'

export function useCurrentApp() {
  const route = useRoute()

  const currentApp = computed(() => getRemoteByPath(route.path, REMOTES) ?? null)

  return {
    remotes: REMOTES,
    currentApp
  }
}
