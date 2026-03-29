import js from '@eslint/js'
import vue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'
import vueParser from 'vue-eslint-parser'

const tsconfigRootDir = import.meta.dirname

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...vue.configs['flat/recommended'],

  {
    rules: {
      'vue/multi-word-component-names': 'off'
    }
  },

  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tseslint.parser,
        tsconfigRootDir,
        ecmaVersion: 'latest',
        sourceType: 'module'
      }
    }
  },

  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
      parserOptions: {
        tsconfigRootDir
      }
    }
  },
  {
    files: ['apps/*/src/**/*.{ts,vue}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'vue-router',
              importNames: ['useRouter'],
              message: 'Use useAppNavigation from core/navigation to keep embedded routing safe.'
            }
          ],
          patterns: [
            {
              group: ['@apps/*', 'apps/*'],
              message: 'Do not import source code from sibling apps directly. Use core/ui contracts or host local loader only.'
            }
          ]
        }
      ]
    }
  },

  {
    ignores: ['**/dist', '**/node_modules', '**/.turbo', '**/coverage']
  }
]
