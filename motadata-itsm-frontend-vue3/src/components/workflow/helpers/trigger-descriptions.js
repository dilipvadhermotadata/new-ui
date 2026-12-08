import { NODE_TYPES } from '@constants/workflowTypes'
import CloneDeep from 'lodash/cloneDeep'

// This function synchronizes trigger descriptions from a node's numbered multiline
// description field, filling in any trigger that doesn't already have its own description while preserving existing ones.
export function hydrateTriggerDescriptions(node) {
  const triggers = CloneDeep(node.configuration?.triggers || [])
  if (node.type !== NODE_TYPES.trigger || triggers.length === 0) {
    return node.configuration || {}
  }

  const numberedLines = String(node.description || '')
    .split('\n')
    .map((line) => line.trim().replace(/^\d+\.\s*/, ''))
    .filter(Boolean)

  if (numberedLines.length === 0) {
    return node.configuration || {}
  }

  return {
    ...(node.configuration || {}),
    triggers: triggers.map((trigger, index) => ({
      ...trigger,
      description: trigger.description || numberedLines[index] || '',
    })),
  }
}
