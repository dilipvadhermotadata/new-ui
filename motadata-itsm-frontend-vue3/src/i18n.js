import { createI18n } from 'vue-i18n'
import { getLocaleDataApi } from './api/locale-api'
import { useModulesStore } from '@/state/modulesStore'
import emitter from '@utils/emitter'
import { memoizeAsync } from '@utils/memoize-async'

export const i18n = createI18n({
  legacy: false,
  globalInjection: true,
  locale: import.meta.env.VITE_APP_I18N_LOCALE || 'en',
  fallbackLocale: import.meta.env.VITE_APP_I18N_FALLBACK_LOCALE || 'en',
  silentTranslationWarn: true,
  silentFallbackWarn: true,
  missingWarn: false,
  fallbackWarn: false,
  messages: {
    en: {},
  },
})

// Wrap mergeLocaleMessage so any caller (composable or direct) auto-resolves @:linked.key refs.
// Guard against partial/mocked i18n instances (e.g. in unit tests) where global or
// mergeLocaleMessage may be undefined — skip wrapping rather than crashing on import.
if (i18n.global && typeof i18n.global.mergeLocaleMessage === 'function') {
  const __origMerge = i18n.global.mergeLocaleMessage.bind(i18n.global)
  i18n.global.mergeLocaleMessage = (lang, msgs) => {
    __origMerge(lang, msgs)
    i18n.global.setLocaleMessage(lang, resolveLinkedMessages(i18n.global.getLocaleMessage(lang)))
  }
}

export const setLanguageAttribute = (lang) => {
  const html = document.querySelector('html')
  if (html) {
    html.setAttribute('lang', lang)
  }
}

function setI18nLanguage(lang) {
  i18n.global.locale.value = lang
  i18n.global.fallbackLocale.value = import.meta.env.VITE_APP_I18N_FALLBACK_LOCALE || 'en'
  setLanguageAttribute(lang)
  return lang
}

export function getCurrentI18nLanguage() {
  return i18n.global.locale.value || import.meta.env.VITE_APP_I18N_LOCALE || 'en'
}

/* ----------------------------------------------------
   NEW HELPER: Resolve @:linked.keys
---------------------------------------------------- */
function resolveLinkedMessages(messages) {
  const resolved = JSON.parse(JSON.stringify(messages))
  const linkPattern = /@:([a-zA-Z0-9_.-]+)/g

  let hasChanges = true
  let iteration = 0

  while (hasChanges && iteration < 5) {
    hasChanges = false
    iteration++

    const walk = (obj, root) => {
      Object.keys(obj).forEach((key) => {
        const value = obj[key]

        if (typeof value === 'string' && value.includes('@:')) {
          const replaced = value.replace(linkPattern, (_, refKey) => {
            const ref = refKey.split('.').reduce((acc, k) => acc?.[k], root)
            if (typeof ref === 'string') {
              hasChanges = true
              return ref
            }
            return `@:${refKey}` // Keep original if not found
          })
          obj[key] = replaced
        } else if (typeof value === 'object' && value !== null) {
          walk(value, root)
        }
      })
    }
    walk(resolved, resolved)
  }
  return resolved
}

// Dedup identical (locale, moduleKeys) requests across call sites — App.vue,
// login-layout, _base-module.vue etc. all call this independently for the
// same module data, which otherwise fires one network request each.
const fetchModuleTranslations = memoizeAsync(async (currentLang, moduleKeys, mainKey, merge) => {
  const localeMessages = await getLocaleDataApi(currentLang, moduleKeys)

  // Fold dependent-key contents into the main key namespace so that
  // t('<mainKey>.<sharedLabel>') resolves even when defined under a dependent key.
  if (merge && mainKey) {
    localeMessages[mainKey] = moduleKeys
      .filter((k) => k !== mainKey)
      .reduce((acc, k) => ({ ...acc, ...(localeMessages[k] || {}) }), {
        ...localeMessages[mainKey],
      })
  }

  // mergeLocaleMessage wrapper auto-resolves @:linked.key refs.
  i18n.global.mergeLocaleMessage(currentLang, localeMessages)
})

export async function loadModuleTranslations(moduleName, lang = null, options = {}) {
  const currentLang = lang || getCurrentI18nLanguage()
  const { mainKey, merge } = options
  const moduleKeys = Array.isArray(moduleName) ? moduleName : [moduleName]
  const cacheKey = `${currentLang}:${[...moduleKeys].sort().join(',')}`

  try {
    await fetchModuleTranslations(cacheKey, currentLang, moduleKeys, mainKey, merge)
    // Read after the await, not inside the memoized fn — the cached promise would
    // otherwise resolve to a snapshot taken before any later merge.
    return i18n.global.getLocaleMessage(currentLang)
  } catch (error) {
    console.error(`Failed to load translations for ${moduleName}`, error)
    return null
  }
}

export const clearTranslationCache = () => fetchModuleTranslations.clear()

export async function updateApplicationLocale(lang) {
  const modulesStore = useModulesStore()
  const moduleTranslationKey = modulesStore.currentModule
    ? modulesStore.currentModule.getTranslationKey()
    : 'auth-module'

  // Stay on the current language rather than switching to one whose messages failed to load.
  if (!(await loadModuleTranslations(moduleTranslationKey, lang))) {
    return getCurrentI18nLanguage()
  }

  window.globallyLocaleLoaded = true
  emitter.emit('app:globallyLocaleLoaded')

  return setI18nLanguage(lang)
}

export default i18n
