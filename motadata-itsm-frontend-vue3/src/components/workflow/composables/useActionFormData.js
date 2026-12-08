import { computed } from 'vue'

/**
 * Two-way proxy for an action node's single configured action.
 *
 * Every action drawer stores its configuration as a one-element `actions` array
 * and edits `actions[0]`. The write side is the node's save path -- the object
 * built here is what reaches the transform layer and then the server -- so the
 * shape is spelled out explicitly rather than inferred.
 *
 * @param {object} props component props (must carry `modelValue`)
 * @param {Function} emit component emit
 * @param {object} config
 * @param {string|Function} config.actionType value stamped on the action itself
 * @param {string|Function} config.serverActionType value stamped on the wrapper object
 * @param {Function} [config.action] resolves the `action` key; omit for the two
 *   drawers that never wrote one
 * @param {Function} [config.extra] extra keys merged into the action on write
 * @param {Function} [config.fallback] value when no action exists yet; defaults
 *   to a fresh {}. A factory, so callers never share one mutable default.
 * @param {boolean} [config.preserveModel=false] spread the existing modelValue
 *   into the emitted wrapper, which three drawers rely on to keep sibling keys
 */
export function useActionFormData(props, emit, config) {
  const {
    actionType,
    serverActionType,
    action,
    extra,
    fallback = () => ({}),
    preserveModel = false,
  } = config

  const resolve = (v) => (typeof v === 'function' ? v() : v)

  return computed({
    get() {
      return (props.modelValue || {}).actions?.[0] || fallback()
    },
    set(value) {
      emit('update:modelValue', {
        ...(preserveModel ? props.modelValue : {}),
        actions: [
          {
            ...value,
            actionType: resolve(actionType),
            ...(action ? { action: action() } : {}),
            ...(extra ? extra() : {}),
          },
        ],
        actionType: resolve(serverActionType),
      })
    },
  })
}
