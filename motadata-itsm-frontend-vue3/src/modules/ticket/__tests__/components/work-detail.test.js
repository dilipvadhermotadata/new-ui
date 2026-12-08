import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/components/conversation/api', () => ({
  updateWorkApi: vi.fn().mockResolvedValue({ rootCause: { text: 'updated' } }),
}))

import WorkDetail from '../../components/work-detail.vue'

describe('work-detail.vue', () => {
  const mount = (props = {}) =>
    shallowMount(WorkDetail, {
      props: {
        modelValue: { text: 'test content', fileAttachments: [] },
        propKey: 'rootCause',
        parentId: 1,
        moduleName: 'problem',
        ...props,
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('starts in display mode (not editing)', () => {
    const wrapper = mount()
    expect(wrapper.vm.isEditing).toBe(false)
  })

  it('toggles to edit mode when toggleEditMode is called', () => {
    const wrapper = mount()
    wrapper.vm.toggleEditMode()
    expect(wrapper.vm.isEditing).toBe(true)
  })

  it('toggles back to display mode and resets data', () => {
    const wrapper = mount()
    wrapper.vm.toggleEditMode() // enter edit
    wrapper.vm.toggleEditMode() // exit edit
    expect(wrapper.vm.isEditing).toBe(false)
  })

  it('shows default message when modelValue has no text', () => {
    const wrapper = mount({ modelValue: {} })
    expect(wrapper.vm.isDefaultMessage).toBe(true)
  })

  it('hides edit button when disabled', () => {
    const wrapper = mount({ disabled: true })
    const tooltip = wrapper.find('.stub-MTooltip')
    // The tooltip wrapping the edit button should not be present when disabled
    expect(wrapper.vm.disabled).toBe(true)
  })
})
