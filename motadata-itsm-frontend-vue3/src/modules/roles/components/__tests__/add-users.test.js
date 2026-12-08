import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import AddUsers from '../add-users.vue'

describe('AddUsers component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountAddUsers(props = {}) {
    return shallowMount(AddUsers, {
      props: {
        excludeIds: [],
        cxoUsers: [],
        ...props,
      },
      global: {
        stubs: {
          MPopover: {
            props: ['open', 'trigger', 'placement', 'overlayStyle'],
            emits: ['openChange', 'hide'],
            template: `<div data-test="popover" :data-open="open"><slot name="trigger" /><slot name="content" /></div>`,
          },
          FlotoAnchorLink: {
            emits: ['click'],
            template: '<a data-test="add-user-link" @click="$emit(\'click\')"><slot /></a>',
          },
          MIcon: { template: '<i />' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          FlotoForm: {
            emits: ['submit'],
            template:
              '<form data-test="form" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
          },
          FlotoFormItem: {
            props: ['label'],
            template: '<div><slot /></div>',
          },
          FlotoTechnicianPicker: {
            props: ['modelValue', 'excludeIds', 'additionalOptions', 'hideTenant', 'multiple'],
            emits: ['update:modelValue'],
            template: '<div data-test="tech-picker" />',
          },
          MButton: {
            props: ['type', 'loading', 'variant'],
            emits: ['click'],
            template:
              '<button :data-test="type || \'btn\'" @click="$emit(\'click\')"><slot /></button>',
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountAddUsers()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with isOpen=false', () => {
    const wrapper = mountAddUsers()
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
  })

  it('starts with empty users array', () => {
    const wrapper = mountAddUsers()
    expect(wrapper.vm.$.setupState.users).toEqual([])
  })

  it('starts with processing=false', () => {
    const wrapper = mountAddUsers()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('toggles isOpen when add-user link is clicked', async () => {
    const wrapper = mountAddUsers()
    const link = wrapper.find('[data-test="add-user-link"]')
    await link.trigger('click')
    expect(wrapper.vm.$.setupState.isOpen).toBe(true)
    await link.trigger('click')
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
  })

  it('handleVisibleChange updates isOpen', () => {
    const wrapper = mountAddUsers()
    wrapper.vm.$.setupState.handleVisibleChange(true)
    expect(wrapper.vm.$.setupState.isOpen).toBe(true)
    wrapper.vm.$.setupState.handleVisibleChange(false)
    expect(wrapper.vm.$.setupState.isOpen).toBe(false)
  })

  it('hide() sets isOpen to false and clears users', () => {
    const wrapper = mountAddUsers()
    const state = wrapper.vm.$.setupState
    state.isOpen = true
    state.users = [1, 2, 3]
    state.hide()
    expect(state.isOpen).toBe(false)
    expect(state.users).toEqual([])
  })

  it('onSubmit emits submit with users and calls hide()', async () => {
    const wrapper = mountAddUsers()
    const state = wrapper.vm.$.setupState
    state.users = [10, 20]
    state.isOpen = true
    state.onSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0]).toEqual([[10, 20]])
    expect(state.isOpen).toBe(false)
    expect(state.users).toEqual([])
  })

  it('accepts excludeIds prop', () => {
    const wrapper = mountAddUsers({ excludeIds: [1, 2, 3] })
    expect(wrapper.props('excludeIds')).toEqual([1, 2, 3])
  })

  it('accepts cxoUsers prop', () => {
    const wrapper = mountAddUsers({ cxoUsers: [{ id: 1, name: 'CXO' }] })
    expect(wrapper.props('cxoUsers')).toEqual([{ id: 1, name: 'CXO' }])
  })

  it('has default excludeIds as empty array', () => {
    const wrapper = mountAddUsers()
    expect(wrapper.props('excludeIds')).toEqual([])
  })

  it('has default cxoUsers as empty array', () => {
    const wrapper = mountAddUsers()
    expect(wrapper.props('cxoUsers')).toEqual([])
  })
})
