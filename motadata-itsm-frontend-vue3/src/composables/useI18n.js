import { useI18n as vueUseI18n } from 'vue-i18n'
import { useModulesStore } from '@/state/modulesStore'

export function useI18n() {
  const i18n = vueUseI18n()
  const modulesStore = useModulesStore()

  // Helper to get module prefixed key
  const getModuleKey = (key) => {
    if (modulesStore.currentModule) {
      const moduleKey = modulesStore.currentModule.getTranslationKey()
      if (moduleKey) {
        return `${moduleKey}.${key}`
      }
    }
    return key
  }

  // Standard t function
  const t = (key, ...args) => {
    return i18n.t(key, ...args)
  }

  // Module-specific translation helper (matches Vue 2 __t)
  const __t = (key, ...args) => {
    return i18n.t(getModuleKey(key), ...args)
  }

  // Pluralization helper
  const tc = (key, count, ...args) => {
    // Vue I18n v9+ uses the "plural" option in t()
    if (typeof count === 'number') {
      const options = args[0] && typeof args[0] === 'object' ? { ...args[0], count } : { count }
      return i18n.t(key, options)
    }
    return i18n.t(key, ...args)
  }

  // Module-specific pluralization helper (matches Vue 2 __tc)
  const __tc = (key, count, ...args) => {
    return tc(getModuleKey(key), count, ...args)
  }

  return {
    ...i18n, // Spread all original properties (t, rt, d, n, etc.)
    t, // Overwrite with our wrapper
    tc, // Add tc helper
    __t, // Add module-specific helper
    ___t: __t, // Alias for triple underscore as requested
    __tc, // Add module-specific plural helper
  }
}
