import '@tabler/icons-webfont/dist/tabler-icons.min.css'
import 'vuetify/styles'

import { h, mergeProps } from 'vue'
import { createVuetify } from 'vuetify/framework'
import { ru } from 'vuetify/locale'
import { aliases as tablerIconifyAliases } from 'vuetify/iconsets/tabler'
import type { IconAliases, IconProps, IconSet } from 'vuetify/framework'
import { VDateInput } from 'vuetify/labs/VDateInput'
import colors from 'vuetify/util/colors'

const SHARED_PALETTE = {
  primary: colors.blue.base,
  secondary: colors.purple.lighten2
}

const tablerAliases = Object.fromEntries(
  Object.entries(tablerIconifyAliases).map(([key, value]) => [
    key,
    typeof value === 'string' ? value.replace(/^i-tabler:/, '') : value
  ])
) as IconAliases

const tablerWebfont: IconSet = {
  component: ((props: IconProps) => {
    const { tag, icon, ...rest } = props as IconProps & Record<string, unknown>
    const tagName = typeof tag === 'string' ? tag : 'i'
    const iconSlug =
      typeof icon === 'string' ? icon : Array.isArray(icon) ? '' : ''
    return h(
      tagName,
      mergeProps(rest, {
        class: ['ti', iconSlug ? `ti-${iconSlug}` : '']
      })
    )
  }) as IconSet['component']
}

export function createAppVuetify() {
  return createVuetify({
    theme: {
      defaultTheme: 'light',
      themes: {
        light: {
          dark: false,
          colors: {
            primary: SHARED_PALETTE.primary,
            secondary: SHARED_PALETTE.secondary
          }
        },
        dark: {
          dark: true,
          colors: {
            primary: SHARED_PALETTE.primary,
            secondary: SHARED_PALETTE.secondary
          }
        }
      }
    },

    defaults: {
      global: {},
      VCheckbox: {
        color: "primary",
        density: "compact",
      },
      VDataTable: {
        itemsPerPageOptions: [10, 20, 50, -1]
      },
      VDataTableServer: {
        itemsPerPageOptions: [10, 20, 50, -1]
      },
      VTextField: {
        color: "primary",
        density: "compact",
        variant: "outlined"
      },
      VTextArea: {
        color: "primary",
        density: "compact",
        variant: "outlined"
      },
      VTooltip: {
        location: 'top'
      }
    },

    icons: {
      defaultSet: 'tabler',
      aliases: tablerAliases,
      sets: {
        tabler: tablerWebfont
      }
    },

    components: {
      VDateInput
    },

    locale: {
      locale: 'ru',
      messages: {
        ru: {
          ...ru,
          dataIterator: {
            noResultsText: 'Данные отсутствуют',
            loadingText: 'Загрузка...'
          },
          dataTable: {
            itemsPerPageText: 'Записей на странице:',
            ariaLabel: {
              sortDescending: 'Упорядочено по убыванию.',
              sortAscending: 'Упорядочено по возрастанию.',
              sortNone: 'Не упорядочено.',
              activateNone: 'Активируйте, чтобы убрать сортировку.',
              activateDescending: 'Активируйте для упорядочивания убыванию.',
              activateAscending: 'Активируйте для упорядочивания по возрастанию.'
            },
            sortBy: 'Сортировать по'
          },
          noDataText: 'Данные отсутствуют'
        }
      }
    }
  })
}
