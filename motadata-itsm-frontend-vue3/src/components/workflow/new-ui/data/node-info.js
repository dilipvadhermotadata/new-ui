/**
 * Accessors + parsers for the node-picker hover popover and field help.
 *
 * All display text comes from the i18n locale (loaded from the backend) — there is NO
 * bundled English copy; the locale is the single source of truth:
 *   wf_node.<module>.<action>.{name,description,howToUse,output,suggestedName}
 *   wf_field_info.<field>
 * The wf_node message tree also serves as the structural index of which module→action
 * entries exist.
 */
import i18n from '@/i18n'
import { getModuleTranslator } from '@utils/get-module-translator'
import moduleConfig from '@modules/advanced-workflow/config'

// Flow categories all resolve to the single 'flows' module bucket.
const FLOW_CATEGORY_KEYS = ['if_else', 'branch', 'merge', 'loop', 'wait_node']

// Tolerate a few backend category-key spellings that differ from the locale keys.
const CATEGORY_ALIAS = {
  hardware_asset: 'asset_hardware',
  software_asset: 'asset_software',
  non_it: 'asset_non_it',
  annoucement: 'announcement',
  deployment: 'remote_deployment',
}

// Resolve a locale key; '' when it isn't present (vue-i18n echoes the key back).
function localized(key) {
  const val = getModuleTranslator(moduleConfig.translationKey)(key)
  const prefixed = `${moduleConfig.translationKey}.${key}`
  return val && val !== key && val !== prefixed ? val : ''
}

// The wf_node message tree for the active locale — the structural index of which
// module/action entries exist (there is no bundled index any more).
function wfNodeTree() {
  const g = i18n.global
  const locale = (g.locale && g.locale.value) || 'en'
  const msgs = g.getLocaleMessage(locale) || {}
  return (msgs[moduleConfig.translationKey] || {}).wf_node || {}
}

/**
 * Map a picker category (from the backend supportNodeActionData) to a wf_node module
 * key, or '' when the category has no matching locale entry.
 * @param {{key?: string, type?: string}} category
 * @returns {string}
 */
export function getModuleKeyForCategory(category) {
  if (!category) return ''
  if (category.type === 'flows' || FLOW_CATEGORY_KEYS.includes(category.key)) return 'flows'
  const tree = wfNodeTree()
  if (tree[category.key]) return category.key
  const alias = CATEGORY_ALIAS[category.key]
  return alias && tree[alias] ? alias : ''
}

/**
 * Popover content by module + action key, entirely from the locale.
 * @param {string} moduleKey - e.g. 'request', 'flows', 'asset_hardware'
 * @param {string} actionKey - e.g. 'create_incident', 'update_entry', 'if_else'
 * @returns {{name, description, howToUse, output, suggestedName}|null}
 */
export function getNodeInfo(moduleKey, actionKey) {
  if (!moduleKey || !actionKey) return null
  const base = `wf_node.${moduleKey}.${actionKey}`
  const info = {
    name: localized(`${base}.name`),
    description: localized(`${base}.description`),
    howToUse: localized(`${base}.howToUse`),
    output: localized(`${base}.output`),
    suggestedName: localized(`${base}.suggestedName`),
  }
  return info.name || info.description ? info : null
}

/** Convenience: resolve straight from a picker category + action key. */
export function getNodeInfoForCategory(category, actionKey) {
  return getNodeInfo(getModuleKeyForCategory(category), actionKey)
}

/** All node entries for a module as an array of { actionKey, ...info }. */
export function getModuleNodes(moduleKey) {
  const mod = wfNodeTree()[moduleKey]
  if (!mod) return []
  return Object.keys(mod).map((actionKey) => ({
    actionKey,
    ...(getNodeInfo(moduleKey, actionKey) || {}),
  }))
}

/** Help text for a config field (Source Node, Direct, Reference, …). */
export function getFieldInfo(fieldName) {
  if (!fieldName) return ''
  return localized(`wf_field_info.${fieldName}`)
}

const POSITIVE = ['true', 'if', 'approved', 'success', 'yes', 'matched', 'parallel execution']
const NEGATIVE = ['false', 'else', 'rejected', 'timeout', 'no']

/** Colour tone of an output line from its leading keyword (green/red dots). */
function detectTone(text) {
  const head = text
    .split(/[:\-–]/)[0]
    .trim()
    .toLowerCase()
  if (POSITIVE.includes(head)) return 'positive'
  if (NEGATIVE.includes(head)) return 'negative'
  return 'neutral'
}

/**
 * Parse an Output cell into renderable lines.
 * Lines starting with '•' are bullets; tone derived from the leading word.
 * @param {string} output
 * @returns {Array<{text, bullet, tone}>}
 */
export function parseOutput(output) {
  if (!output) return []
  return output
    .split('\n')
    .map((raw) => {
      let text = raw.trim()
      const bullet = text.startsWith('•')
      if (bullet) text = text.replace(/^•\s*/, '').trim()
      return { text, bullet, tone: detectTone(text) }
    })
    .filter((l) => l.text)
}
