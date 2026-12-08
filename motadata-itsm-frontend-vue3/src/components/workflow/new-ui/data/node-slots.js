/**
 * Output "slots" for a node — one per outgoing connection label. Drives the
 * "Next Node Selection" section: each slot is either filled (a connected node)
 * or empty (an "add the next step" dropzone). Mirrors the connection-label
 * model enforced by WorkflowProvider.validateConnection, so adding from here is
 * identical to adding from the canvas.
 *
 * Each slot: { label, labelKey?, labelText?, hintKey }
 *   - label    : the connection label used when creating the edge ('' | 'true' | branch name | …)
 *   - labelKey : i18n key for the slot's display title (when not user-defined)
 *   - labelText: literal display title (used for user-defined branch names)
 *   - hintKey  : i18n key for the empty-dropzone hint
 */
import { NODE_TYPES } from '@constants/workflowTypes'

// Mirror of WorkflowProvider.hasValidMaxWaitTime.
function hasValidMaxWaitTime(v) {
  if (v === null || v === undefined || v === '') return false
  if (typeof v === 'number') return v > 0
  if (typeof v === 'string') return v.length > 0
  if (typeof v === 'object') return true
  return false
}

export function getNodeOutputSlots(node) {
  if (!node) return []
  const type = node.type
  const cfg = node.configuration || {}

  if (type === NODE_TYPES.if_else) {
    return [
      { label: 'true', labelKey: 'if', hintKey: 'add_step_when_condition_is_met' },
      { label: 'false', labelKey: 'else', hintKey: 'add_step_when_condition_is_not_met' },
    ]
  }

  if (type === NODE_TYPES.merge) {
    return [
      { label: 'success', labelKey: 'success', hintKey: 'add_the_next_step_after_this_node' },
      { label: 'timeout', labelKey: 'timeout', hintKey: 'add_the_next_step_after_this_node' },
    ]
  }

  if (type === NODE_TYPES.branch) {
    // A freshly-added branch has no description yet — fall back to "Branch N" via
    // an i18n key so the label never resolves to t(undefined) (which throws and
    // blanks the whole Next Node Selection section).
    const slots = (cfg.branches || []).map((b, index) => ({
      label: b.description,
      labelText: b.description || '',
      labelFallbackKey: 'branch_n',
      labelFallbackParams: { n: index + 1 },
      hintKey: 'add_the_next_step',
    }))
    // Every branch node always has a Default branch ("no conditions met" path), so
    // show it unconditionally — cfg.defaultBranch may not be written yet on a
    // freshly-added branch, which otherwise left this whole section blank.
    slots.push({
      label: 'Default',
      labelText: cfg.defaultBranch?.description || '',
      labelFallbackKey: 'default',
      hintKey: 'add_the_next_step',
    })
    return slots
  }

  if (type === NODE_TYPES.wait_node) {
    if (cfg.waitType === 'wait_until_condition_met') {
      const slots = [
        { label: 'success', labelKey: 'success', hintKey: 'add_the_next_step_after_wait_node' },
      ]
      if (hasValidMaxWaitTime(cfg.maxWaitTime)) {
        slots.push({
          label: 'timeout',
          labelKey: 'timeout',
          hintKey: 'add_the_next_step_after_wait_node',
        })
      }
      return slots
    }
    return [{ label: '', labelKey: 'next_step', hintKey: 'add_the_next_step_after_wait_node' }]
  }

  if (type === NODE_TYPES.loop) {
    return [
      {
        label: '',
        labelKey: 'when_loop_completes',
        hintKey: 'add_the_next_step_to_run_once_the_loop_completes',
      },
    ]
  }

  if (type === NODE_TYPES.trigger) {
    return [
      { label: '', labelKey: 'next_step', hintKey: 'add_the_next_step_to_continue_this_workflow' },
    ]
  }

  // action and anything else: a single "next step" slot.
  return [{ label: '', labelKey: 'next_step', hintKey: 'add_the_next_step_after_this_node' }]
}
