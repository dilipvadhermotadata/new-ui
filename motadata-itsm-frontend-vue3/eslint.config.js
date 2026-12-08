import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import prettier from 'eslint-config-prettier'
import globals from "globals";

export default [
  // Ignore build output and dependencies
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'ui/**',
      'vue2-code/**',
      'public/**',
      '*.config.js',
      '*.config.mjs',
      'build.js',
    ],
  },

  // Base JS rules
  js.configs.recommended,

  // Vue 3 essential rules
  ...pluginVue.configs['flat/essential'],

  // Prettier compat (disables conflicting rules)
  prettier,

  // Project-specific overrides
  {
    files: ['src/**/*.{js,vue}'],
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: {
       ...globals.browser,
       ...globals.es2021,
       ...globals.node
      },
    },
    rules: {
      // Relax rules that are too noisy for a migration project
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': 'off',
      'no-debugger': 'warn',

      // Vue 3 specific
      'vue/multi-word-component-names': 'off',
      'vue/no-reserved-component-names': 'warn',
      'vue/component-definition-name-casing': ['warn', 'PascalCase'],
      'vue/no-deprecated-slot-attribute': 'warn',
      'vue/no-deprecated-v-on-native-modifier': 'warn',
      'vue/no-deprecated-destroyed-lifecycle': 'error',
      'vue/no-deprecated-dollar-listeners-api': 'error',
      'vue/no-deprecated-events-api': 'error',
      'vue/no-deprecated-filter': 'error',
      'vue/no-mutating-props': 'off',
      'vue/no-unused-vars': 'off',
      'no-useless-assignment': 'off',
      'no-useless-escape':'off',
      'no-useless-catch':'off',
      'no-unused-vars':'off',
      'no-constant-binary-expression':'off',
      'no-empty':'off'
    },
  },
]
