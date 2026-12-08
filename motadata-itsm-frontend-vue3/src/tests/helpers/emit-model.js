/**
 * Fire a child's v-model update so the parent's inline `v-model` / `@update:*`
 * handler runs. Works on the prop-less global stubs, whose own templates never emit.
 *
 *   import { emitModel } from '@tests/helpers/emit-model'
 *
 *   await emitModel(wrapper, 'FlotoDropdownPicker', 5, { index: 1 })
 *   await emitModel(wrapper, 'MSelect', 'high', { event: 'update:value' })
 *   expect(wrapper.emitted('update:modelValue').at(-1)[0]).toMatchObject({ priorityId: 5 })
 */

import { nextTick } from 'vue'

export async function emitModel(
  wrapper,
  component,
  value,
  { index = 0, event = 'update:modelValue' } = {}
) {
  const query = typeof component === 'string' ? { name: component } : component
  const matches = wrapper.findAllComponents(query)
  if (!matches[index]) {
    const label = typeof component === 'string' ? component : component.name
    throw new Error(`emitModel: no ${label} at index ${index} (found ${matches.length})`)
  }
  matches[index].vm.$emit(event, value)
  await nextTick()
  return matches[index]
}
