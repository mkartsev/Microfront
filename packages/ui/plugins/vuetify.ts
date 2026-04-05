import '@tabler/icons-webfont/dist/tabler-icons.min.css'
import 'vuetify/styles'

import { h, mergeProps } from 'vue'
import { createVuetify } from 'vuetify/framework'
import { ru } from 'vuetify/locale'
import { aliases as tablerIconifyAliases } from 'vuetify/iconsets/tabler'
import type { IconAliases, IconProps, IconSet } from 'vuetify/framework'
import { VDateInput } from 'vuetify/labs/VDateInput'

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

export function createAppVuetify(options?: { defaultTheme?: string, defaultAppearance?: string }) {
  return createVuetify({
    theme: {
      defaultTheme: options?.defaultTheme ?? 'light',
      defaultAppearance: options?.defaultAppearance ?? 'eksmo',
      themes: {
        light: {
          dark: false,
          colors: {
            primary: '#1867C0',
            secondary: '#00838F',
            error: '#B00020',
            info: '#1565C0',
            success: '#2E7D32',
            warning: '#F57C00',
            background: '#F5F7FA',
            surface: '#FFFFFF',
            'surface-bright': '#FFFFFF',
            'surface-light': '#ECEFF1',
            'surface-variant': '#E3E8EF',
            'on-surface-variant': '#37474F',
            'primary-darken-1': '#155FA0',
            'secondary-darken-1': '#006064'
          }
        },
        dark: {
          dark: true,
          colors: {
            primary: '#64B5F6',
            secondary: '#4DD0E1',
            error: '#EF5350',
            info: '#42A5F5',
            success: '#81C784',
            warning: '#FFB74D',
            background: '#121212',
            surface: '#1E1E1E',
            'surface-bright': '#2D2D2D',
            'surface-light': '#252525',
            'surface-variant': '#49454F',
            'on-surface-variant': '#E7E0EC',
            'primary-darken-1': '#42A5F5',
            'secondary-darken-1': '#26C6DA'
           }
        }
      }
    },

    defaults: {
      global: {},
      VCheckbox: {
        color: 'primary',
        density: 'compact'
      },
      VDataTable: {
        itemsPerPageOptions: [10, 20, 50, -1]
      },
      VDataTableServer: {
        itemsPerPageOptions: [10, 20, 50, -1]
      },
      VTextField: {
        color: 'primary',
        density: 'compact',
        variant: 'outlined'
      },
      VTextArea: {
        color: 'primary',
        density: 'compact',
        variant: 'outlined'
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
