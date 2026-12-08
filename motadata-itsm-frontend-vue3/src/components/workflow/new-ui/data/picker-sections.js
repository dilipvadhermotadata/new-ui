/**
 * Section grouping for the Node Selection picker. Sections regroup the backend
 * categories into the design's buckets (Conditional Flows / ITSM Modules /
 * Asset & CMDB / Utilities). Category keys come from the shared app constants;
 * the short descriptions come from the i18n locale (wf_category_short.<key>).
 *
 * `labelKey` are i18n keys; `categories` are canonical category keys in order.
 * A category not present in supportNodeActionData is skipped, so this is safe
 * across licences/editions.
 */
import Constants from '@constants'
import { NODE_TYPES } from '@constants/workflowTypes'
import { getModuleTranslator } from '@utils/get-module-translator'
import moduleConfig from '@modules/advanced-workflow/config'

// Utility actions have no dedicated app constant yet.
const NOTIFICATION = 'notification'
const HTTP_REQUEST = 'http_request'
const PLUGIN = 'plugin'

export const PICKER_SECTIONS = [
  {
    key: 'conditional_flows',
    labelKey: 'conditional_flows',
    categories: [
      NODE_TYPES.if_else,
      NODE_TYPES.branch,
      NODE_TYPES.merge,
      NODE_TYPES.loop,
      NODE_TYPES.wait_node,
    ],
  },
  {
    key: 'itsm_modules',
    // Renamed to "Service Desk" (translation added in the backend).
    labelKey: 'service_desk',
    categories: [
      Constants.REQUEST,
      Constants.PROBLEM,
      Constants.CHANGE,
      Constants.RELEASE,
      Constants.TASK,
      Constants.APPROVAL,
      Constants.USER,
    ],
  },
  {
    key: 'asset_cmdb',
    // Renamed to "IT Operations" (translation added in the backend).
    labelKey: 'it_operations',
    categories: [
      Constants.ASSET_HARDWARE,
      Constants.ASSET_SOFTWARE,
      Constants.ASSET_NON_IT,
      Constants.CMDB,
      Constants.ASSET_MOVEMENT,
    ],
  },
  {
    key: 'communication_and_integration',
    labelKey: 'communication_and_integration',
    categories: [NOTIFICATION, HTTP_REQUEST, PLUGIN, Constants.ANNOUNCEMENT],
  },
  {
    // Deployment gets its own section (moved out of Communication & Integration).
    key: 'deployment',
    labelKey: 'deployment',
    categories: [Constants.REMOTE_DEPLOYMENT],
  },
]

// Backend category-key spellings → canonical key used above.
const CATEGORY_ALIAS = {
  hardware_asset: Constants.ASSET_HARDWARE,
  software_asset: Constants.ASSET_SOFTWARE,
  non_it: Constants.ASSET_NON_IT,
  annoucement: Constants.ANNOUNCEMENT,
  deployment: Constants.REMOTE_DEPLOYMENT,
}

export function canonicalCategoryKey(key) {
  return CATEGORY_ALIAS[key] || key
}

export function getCategoryShort(key) {
  const localeKey = `wf_category_short.${canonicalCategoryKey(key)}`
  const val = getModuleTranslator(moduleConfig.translationKey)(localeKey)
  // A missing translation comes back as the key itself — either the bare `localeKey` or,
  // via the module translator, the `<module>.<localeKey>` path. Both END WITH `localeKey`,
  // so treat them as "no copy" and return '' instead of surfacing a raw key in the UI.
  // (The previous `val !== localeKey` check missed the prefixed form.)
  return val && !val.endsWith(localeKey) ? val : ''
}

/** Section key that owns a given category key (for grouping / tabs). */
export function getSectionForCategory(key) {
  const canon = canonicalCategoryKey(key)
  const section = PICKER_SECTIONS.find((s) => s.categories.includes(canon))
  return section ? section.key : null
}
