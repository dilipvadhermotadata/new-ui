import Constants from '@constants'
import { storeToRefs } from 'pinia'
import { computed } from 'vue'
import { useKeywordStore } from './keywordStore'

/**
 * How to use in a Vue component:
 *
 * <script setup>
 * import { useKeywordComputed, useKeywordMethods } from '@/state/keyword/helpers'
 *
 * // Specify the module name you want to work with
 * const moduleName = 'yourModuleName'
 *
 * // Get computed keywords for the module
 * const { keywords } = useKeywordComputed(moduleName)
 *
 * const { fetchKeywords: fetchRequestKeywords } = useKeywordMethods("request");
 *
 * // Get methods for fetching/destroying keywords
 * const { fetchKeywords, fetchResponseTemplateKeywords, destroyKeywords } = useKeywordMethods(moduleName)
 *
 * // Example: Fetch keywords on mount
 * onMounted(() => {
 *   fetchKeywords()
 * })
 * </script>
 */

// Modules supported by the `/<module>/keywords` backend endpoint. Mirrors the
// Vuex namespaces registered in Vue 2's `state/modules/keyword/module.js`.
// Virtual modules like `asset_update` (which the parent remaps to a real
// sub-module before fetching) are intentionally excluded so callers cannot
// trigger an `Invalid parameter <module>` API error.
const SUPPORTED_KEYWORD_MODULES = new Set([
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.ASSET,
  Constants.CMDB,
  Constants.ASSET_HARDWARE,
  Constants.ASSET_SOFTWARE,
  Constants.ASSET_NON_IT,
  Constants.ASSET_CONSUMABLE,
  Constants.ASSET_MOVEMENT,
  Constants.CONTRACT,
  Constants.PURCHASE,
  Constants.TASK,
  Constants.USER,
  Constants.USER_LEAVE,
  Constants.SOFTWARE_LICENSE,
  Constants.KNOWLEDGE,
  Constants.USER_SURVEY,
  Constants.PROJECT,
  Constants.AUTO_TICKET_CREATE,
  Constants.AUTO_TASK_CREATE,
  Constants.ASSET_FIELD_TRANSITION_HISTORY,
  Constants.CI_FIELD_TRANSITION_HISTORY,
])

const noop = () => {}

export const useKeywordComputed = (moduleName) => {
  const store = useKeywordStore()
  const { keywords } = storeToRefs(store)
  const keywordsForModule = computed(() =>
    SUPPORTED_KEYWORD_MODULES.has(moduleName) ? keywords.value[moduleName] || {} : {}
  )
  return {
    keywords: keywordsForModule,
  }
}

export const useKeywordMethods = (moduleName) => {
  if (!SUPPORTED_KEYWORD_MODULES.has(moduleName)) {
    return {
      fetchKeywords: noop,
      fetchResponseTemplateKeywords: noop,
      destroyKeywords: noop,
    }
  }
  const store = useKeywordStore()
  return {
    fetchKeywords: (params) => store.fetch(moduleName, params),
    fetchResponseTemplateKeywords: () => store.fetchResponseTemplateKeywords(moduleName),
    destroyKeywords: () => store.destroy(moduleName),
  }
}

export { useKeywordStore }
