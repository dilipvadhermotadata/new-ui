import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'

// Static docs link shown in the email error drawer — identical for every error,
// so it is kept here rather than fetched from the API.
export const EMAIL_HOW_TO_SOLVE_URL =
  'https://docs.motadata.com/serviceops-docs/admin-section/support-channels/emails/'

// Resolves the "why this happens / how to fix" bullets for an email error code
// from the module translation files. The backend stores each bullet as a flat,
// 1-based numbered key under the lower-cased error code:
//   <code>_why_item_1, <code>_why_item_2, ...
//   <code>_resolution_item_1, <code>_resolution_item_2, ...
// We read the module's translation JSON, pick the matching keys and map them
// (ordered by their numeric suffix) to the translated strings.
export function useEmailErrorResolution() {
  const { __t, locale, getLocaleMessage } = useI18n()
  const modulesStore = useModulesStore()

  // The current module's translation object, e.g.
  // { 'auth-001_why_item_1': '...', 'auth-001_resolution_item_1': '...' }
  const getModuleMessages = () => {
    const moduleKey = modulesStore.currentModule?.getTranslationKey?.()
    if (!moduleKey) return {}
    const messages = getLocaleMessage(locale.value || 'en') || {}
    return messages[moduleKey] || {}
  }

  // Pick every <code>_<group>_item_N key, order by the numeric suffix and map
  // each to its translated string.
  const collectItems = (messages, code, group) => {
    const prefix = `${code}_${group}_item_`
    return Object.keys(messages)
      .filter((key) => key.startsWith(prefix) && /^\d+$/.test(key.slice(prefix.length)))
      .sort((a, b) => Number(a.slice(prefix.length)) - Number(b.slice(prefix.length)))
      .map((key) => __t(key))
  }

  const getErrorResolution = (errorCode) => {
    const code = errorCode ? String(errorCode).toLowerCase() : ''
    if (!code) {
      return { whyBullets: [], howToFixBullets: [], howToSolveUrl: EMAIL_HOW_TO_SOLVE_URL }
    }
    const messages = getModuleMessages()
    return {
      whyBullets: collectItems(messages, code, 'why'),
      howToFixBullets: collectItems(messages, code, 'resolution'),
      howToSolveUrl: EMAIL_HOW_TO_SOLVE_URL,
    }
  }

  return { getErrorResolution, EMAIL_HOW_TO_SOLVE_URL }
}
