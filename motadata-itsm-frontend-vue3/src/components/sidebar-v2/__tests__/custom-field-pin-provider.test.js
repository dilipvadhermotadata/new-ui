import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import CustomFieldPinProvider from '../custom-field-pin-provider.vue'
import { useCustomFieldPin } from '@/composables/useCustomFieldPin'

let injected
const Consumer = defineComponent({
  setup() {
    injected = useCustomFieldPin()
    return () => h('span', { class: 'consumer' }, 'field')
  },
})

const mountProvider = (props) =>
  mount(CustomFieldPinProvider, {
    props: { isPinned: () => false, togglePin: () => {}, ...props },
    slots: { default: () => h(Consumer) },
  })

describe('CustomFieldPinProvider', () => {
  it('wraps the slot in a hook-class container in pinned mode', () => {
    const w = mountProvider({ mode: 'pinned' })
    expect(w.find('.sidebar-pinned-custom-fields .consumer').exists()).toBe(true)
  })

  it('renders the slot bare in unpinned mode', () => {
    const w = mountProvider({ mode: 'unpinned' })
    expect(w.find('.sidebar-pinned-custom-fields').exists()).toBe(false)
    expect(w.find('.consumer').exists()).toBe(true)
  })

  it('provides the mode and delegates pin lookups and toggles to the props', () => {
    const isPinned = vi.fn((key) => key === 'custom:4')
    const togglePin = vi.fn()
    mountProvider({ mode: 'pinned', isPinned, togglePin })
    expect(injected.mode).toBe('pinned')
    expect(injected.isPinned('custom:4')).toBe(true)
    expect(injected.isPinned('custom:5')).toBe(false)
    injected.togglePin('custom:5')
    expect(togglePin).toHaveBeenCalledWith('custom:5')
  })
})
