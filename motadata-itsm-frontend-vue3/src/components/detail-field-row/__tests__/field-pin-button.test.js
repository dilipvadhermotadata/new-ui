import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import FieldPinButton from '../field-pin-button.vue'

let mockInApproval = false
vi.mock('@/composables/useApprovalDetailHost', () => ({
  useIsApprovalDetailHost: () => mockInApproval,
}))

const MButton = {
  emits: ['click'],
  template: '<button @click="$emit(\'click\', $event)"><slot /></button>',
}
const MTooltip = { template: '<span><slot name="trigger" /><slot /></span>' }
const MIcon = { props: ['name'], template: '<i :data-name="name" />' }

const mountBtn = (pinned) =>
  mount(FieldPinButton, {
    props: { pinned },
    global: {
      stubs: { MTooltip: false, MButton: false, MIcon: false },
      components: { MButton, MTooltip, MIcon },
    },
  })

describe('FieldPinButton', () => {
  beforeEach(() => {
    mockInApproval = false
  })

  it('shows the pin icon and emits toggle on click', async () => {
    const w = mountBtn(false)
    expect(w.find('i').attributes('data-name')).toBe('lucide-pin')
    expect(w.text()).toContain('pin_field')
    await w.find('button').trigger('click')
    expect(w.emitted('toggle')).toHaveLength(1)
  })

  it('shows pin-off and the active class when pinned', () => {
    const w = mountBtn(true)
    expect(w.find('i').attributes('data-name')).toBe('lucide-pin-off')
    expect(w.find('.pfr-pin-btn--active').exists()).toBe(true)
    expect(w.text()).toContain('unpin_field')
  })

  it('renders nothing on the approval screen', () => {
    mockInApproval = true
    const w = mountBtn(true)
    expect(w.find('button').exists()).toBe(false)
  })
})
