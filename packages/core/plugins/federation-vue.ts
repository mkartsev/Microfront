import vue from '@vitejs/plugin-vue'

/**
 * Обёртка над `@vitejs/plugin-vue` для host и remote в **одной вкладке** (Module Federation + общий Vue).
 *
 * **Зачем:** у хоста и ремоута разные Vite-проекты, у каждого свой `root`. Плагин Vue по умолчанию
 * считает идентификатор SFC (`descriptor.id`, `__hmrId`, scoped CSS) как `hash относительного пути`
 * от корня проекта — пути совпадают (`src/App.vue`, `src/pages/...`, …), хеши одинаковые.
 * В браузере при этом **один runtime Vue** (singleton) и **одна** `__VUE_HMR_RUNTIME__`. При HMR в ремоуте
 * обновление приходит с тем же `__hmrId`, что и у корня хоста → Vue **перезаписывает не тот** компонент
 * (типичный симптом: разметка ремоута оказывается под `#app` хоста).
 *
 * **Что делает:** задаёт `features.componentIdGenerator` и добавляет уникальный префикс `scope` к строке,
 * из которой считается id — у host и remote разные `__hmrId` для одноимённых файлов, HMR не пересекается.
 *
 * @param scope — уникальный префикс процесса, например `mf-host` или `mf-remote-<id>` из манифеста
 * @returns стандартный плагин Vue для `plugins` в `vite.config`
 * @see {@link https://github.com/vitejs/vite-plugin-vue/blob/main/packages/plugin-vue/src/utils/descriptorCache.ts @vitejs/plugin-vue — createDescriptor / descriptor.id}
 */
export function federationVuePlugin(scope: string) {
  return vue({
    features: {
      componentIdGenerator: (normalizedPath, source, isProduction, getHash) => getHash(`${scope}/${normalizedPath}` + (isProduction ? source : ''))
    }
  })
}
