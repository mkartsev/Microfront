/// <reference types="vite/client" />
/// <reference types="vuetify" />

import 'vue-router'

interface ImportMetaEnv {
  readonly VITE_API_URL?: string
}

declare module 'vue-router' {
  interface RouteMeta {
    title?: string
  }
}

declare module 'postcss-prefix-selector' {
  interface PostcssPrefixSelectorOptions {
    prefix?: string
    exclude?: ReadonlyArray<string | RegExp>
    ignoreFiles?: ReadonlyArray<string | RegExp>
    includeFiles?: ReadonlyArray<string | RegExp>
    skipGlobalSelectors?: boolean
    transform?: (
      prefix: string,
      selector: string,
      prefixedSelector: string,
      filePath: string,
      rule: import('postcss').Rule
    ) => string
  }

  const postcssPrefixSelector: import('postcss').PluginCreator<PostcssPrefixSelectorOptions>
  export default postcssPrefixSelector
}
