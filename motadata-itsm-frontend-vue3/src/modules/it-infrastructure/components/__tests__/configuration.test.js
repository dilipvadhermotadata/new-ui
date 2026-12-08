import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { h } from 'vue'
import { slotStubs } from '../../__tests__/slot-stubs'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: () => 'gen-id',
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div class="password-input" />',
    props: ['id', 'modelValue', 'label', 'vid', 'rules', 'placeholder', 'wrapperCol'],
  },
}))

vi.mock('@components/data-picker/integration-connector-picker.vue', () => ({
  default: {
    name: 'IntegrationConnectorPicker',
    template: '<div class="integration-connector-picker" />',
    props: ['modelValue', 'searchable', 'asInput'],
    emits: ['update:modelValue'],
  },
}))

vi.mock('@components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    template: '<div class="multiple-form-items" />',
    props: ['modelValue', 'buttonSize', 'showIcon', 'maxItems', 'addBtnText'],
    emits: ['update:modelValue'],
  },
}))

import Configuration from '../configuration.vue'

const MultipleFormItemsStub = {
  name: 'MultipleFormItems',
  template: '<div class="multiple-form-items" />',
  props: ['modelValue', 'buttonSize', 'showIcon', 'maxItems', 'addBtnText'],
  emits: ['update:modelValue'],
}

function mount(props = {}) {
  return shallowMount(Configuration, {
    props: {
      formData: {},
      ...props,
    },
    global: {
      stubs: {
        MultipleFormItems: MultipleFormItemsStub,
      },
    },
  })
}

describe('Configuration component', () => {
  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('initializes formData.urls with one entry when urls is empty on mount', () => {
    const formData = {}
    mount({ formData })
    expect(formData.urls).toBeDefined()
    expect(Array.isArray(formData.urls)).toBe(true)
    expect(formData.urls).toHaveLength(1)
    expect(formData.urls[0]).toHaveProperty('guid', 'gen-id')
  })

  it('does not overwrite formData.urls if already populated', () => {
    const existingUrls = [{ guid: 'existing', url: 'ldap://example.com' }]
    const formData = { urls: existingUrls }
    mount({ formData })
    expect(formData.urls).toBe(existingUrls)
    expect(formData.urls).toHaveLength(1)
  })

  it('serverTypeOptions computed returns an array with 2 items', () => {
    const wrapper = mount()
    const state = wrapper.vm.$.setupState
    expect(Array.isArray(state.serverTypeOptions)).toBe(true)
    expect(state.serverTypeOptions).toHaveLength(2)
  })

  it('serverTypeOptions contains microsoft_ad and open_ldap keys', () => {
    const wrapper = mount()
    const keys = wrapper.vm.$.setupState.serverTypeOptions.map((o) => o.key)
    expect(keys).toContain('microsoft_ad')
    expect(keys).toContain('open_ldap')
  })

  describe('integration connector change confirmation', () => {
    function mountWith(executionStatus, integrationConnectorId) {
      const formData = { executionStatus, integrationConnectorId }
      const wrapper = mount({ formData })
      return { formData, state: wrapper.vm.$.setupState }
    }

    it('applies the change immediately when no sync is running', () => {
      const { formData, state } = mountWith('Idle', 5)

      state.handleConnectorChange(9)

      expect(formData.integrationConnectorId).toBe(9)
      expect(state.pendingConnectorId).toBe(null)
    })

    it('defers the change and asks for confirmation when a sync is running', () => {
      const { formData, state } = mountWith('Running', 5)

      state.handleConnectorChange(9)

      expect(formData.integrationConnectorId).toBe(5)
      expect(state.pendingConnectorId).toBe(9)
    })

    it('asks for confirmation when the running connector is removed', () => {
      const { formData, state } = mountWith('Running', 5)

      // the picker emits its unassignedValue (0) on remove
      state.handleConnectorChange(0)

      expect(formData.integrationConnectorId).toBe(5)
      expect(state.pendingConnectorId).toBe(0)
    })

    it('applies the deferred change on confirm', () => {
      const { formData, state } = mountWith('Running', 5)
      state.handleConnectorChange(0)

      state.applyConnectorChange()

      expect(formData.integrationConnectorId).toBe(0)
      expect(state.pendingConnectorId).toBe(null)
    })

    it('keeps the existing connector when the confirmation is cancelled', () => {
      const { formData, state } = mountWith('Running', 5)
      state.handleConnectorChange(9)

      state.pendingConnectorId = null

      expect(formData.integrationConnectorId).toBe(5)
    })

    it('does not ask for confirmation when the value did not change', () => {
      const { formData, state } = mountWith('Running', 5)

      state.handleConnectorChange(5)

      expect(formData.integrationConnectorId).toBe(5)
      expect(state.pendingConnectorId).toBe(null)
    })
  })

  it('manageSequence moves an item to the front of urls and increments urlsRenderKey', async () => {
    const formData = {
      urls: [
        { guid: 'first', url: 'ldap://primary.com' },
        { guid: 'second', url: 'ldap://secondary.com' },
        { guid: 'third', url: 'ldap://tertiary.com' },
      ],
    }
    const wrapper = mount({ formData })
    const state = wrapper.vm.$.setupState

    const prevKey = state.urlsRenderKey
    state.manageSequence(formData.urls[1], 1)

    expect(formData.urls[0].guid).toBe('second')
    expect(state.urlsRenderKey).toBe(prevKey + 1)
  })

  it('manageSequence does nothing when index is 0', () => {
    const formData = {
      urls: [
        { guid: 'first', url: 'ldap://primary.com' },
        { guid: 'second', url: 'ldap://secondary.com' },
      ],
    }
    const wrapper = mount({ formData })
    const state = wrapper.vm.$.setupState

    const prevKey = state.urlsRenderKey
    state.manageSequence(formData.urls[0], 0)

    // index 0 should not trigger the splice/unshift
    expect(formData.urls[0].guid).toBe('first')
    expect(state.urlsRenderKey).toBe(prevKey)
  })

  describe('rendered slots', () => {
    const add = vi.fn()
    const remove = vi.fn()
    const MultipleFormItems = {
      name: 'MultipleFormItems',
      props: ['modelValue'],
      setup(_, { slots }) {
        return () =>
          h('div', [
            slots['add-item']({ add }),
            ...[0, 1, 2].map((index) =>
              slots.default({
                item: { id: index, url: `u${index}` },
                remove,
                update: vi.fn(),
                index,
              })
            ),
          ])
      },
    }
    const mountFull = (formData) =>
      fullMount(Configuration, {
        props: { formData },
        global: {
          stubs: {
            ...slotStubs([
              'MRow',
              'MCol',
              'MIcon',
              'MTooltip',
              'MButton',
              'MInput',
              'MCheckbox',
              'FlotoFormItem',
              'FlotoConfirmModal',
              'FlotoDropdownPicker',
            ]),
            MultipleFormItems,
          },
        },
      })

    it('adds a url via the add-item slot and removes non-primary urls', async () => {
      const wrapper = mountFull({ urls: [{ guid: 'a' }] })
      await wrapper.find('.border-dashed').trigger('click')
      expect(add).toHaveBeenCalled()
      expect(wrapper.text()).toContain('primary')
      const buttons = wrapper.findAllComponents({ name: 'MButton' })
      expect(buttons).toHaveLength(4)
      await buttons[1].vm.$emit('click')
      expect(remove).toHaveBeenCalledTimes(1)
    })

    it('moves a url to primary from the star button', async () => {
      const formData = { urls: [{ guid: 'a' }, { guid: 'b' }, { guid: 'c' }] }
      const wrapper = mountFull(formData)
      const star = wrapper.findAllComponents({ name: 'MButton' })[0]
      await star.vm.$emit('click')
      expect(formData.urls[0].guid).toBe('b')
    })

    it('updates server type, block-missing-users and connector via emitted events', async () => {
      const formData = {
        urls: [{ guid: 'a' }],
        executionStatus: 'Running',
        integrationConnectorId: 5,
      }
      const wrapper = mountFull(formData)
      await wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'open_ldap')
      expect(formData.serverType).toBe('open_ldap')
      await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change', true)
      expect(formData.blockUnFoundUser).toBe(true)
      wrapper.vm.$.setupState.handleConnectorChange(9)
      await wrapper.vm.$nextTick()
      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      expect(modal.exists()).toBe(true)
      await modal.vm.$emit('confirm')
      expect(formData.integrationConnectorId).toBe(9)
      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(false)
    })

    it('closes the confirm modal on cancel', async () => {
      const wrapper = mountFull({
        urls: [{ guid: 'a' }],
        executionStatus: 'Running',
        integrationConnectorId: 5,
      })
      wrapper.vm.$.setupState.handleConnectorChange(9)
      await wrapper.vm.$nextTick()
      await wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).exists()).toBe(false)
    })
  })
})
