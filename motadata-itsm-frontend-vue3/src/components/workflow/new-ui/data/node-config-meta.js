/**
 * Presentation metadata for each node type's config drawer header
 * (label + one-line subtitle). Icon and accent colour are derived from the
 * shared NODE_TYPE_ICON_MAP / tokens, so only the copy lives here.
 *
 * `labelKey` and `subtitleKey` are i18n keys, resolved at render time.
 * Keyed by NODE_TYPES value.
 */
import { NODE_TYPES } from '@constants/workflowTypes'

export const NODE_CONFIG_META = {
  [NODE_TYPES.trigger]: {
    labelKey: 'trigger',
    subtitleKey: 'trigger_subtitle',
  },
  [NODE_TYPES.if_else]: {
    labelKey: 'if_else',
    subtitleKey: 'if_else_subtitle',
  },
  [NODE_TYPES.branch]: {
    labelKey: 'branch',
    subtitleKey: 'branch_subtitle',
  },
  [NODE_TYPES.merge]: {
    labelKey: 'merge',
    subtitleKey: 'merge_subtitle',
  },
  [NODE_TYPES.loop]: {
    labelKey: 'loop',
    subtitleKey: 'loop_subtitle',
  },
  [NODE_TYPES.wait_node]: {
    labelKey: 'wait_node',
    subtitleKey: 'wait_node_subtitle',
  },
  [NODE_TYPES.action]: {
    labelKey: 'action',
    subtitleKey: 'action_subtitle',
  },
}

export function getNodeConfigMeta(nodeType) {
  return NODE_CONFIG_META[nodeType] || { labelKey: nodeType || '', subtitleKey: '' }
}
