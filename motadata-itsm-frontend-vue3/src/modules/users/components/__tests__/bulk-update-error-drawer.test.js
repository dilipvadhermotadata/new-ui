import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => k, tc: (k, n) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import BulkUpdateErrorDrawer from '../bulk-update-error-drawer.vue'

describe('BulkUpdateErrorDrawer', () => {
  let wrapper

  const createWrapper = (props = {}) => {
    return shallowMount(BulkUpdateErrorDrawer, {
      props: {
        errors: [],
        moduleName: 'technician',
        ...props,
      },
      global: {
        stubs: {
          FlotoDrawer: {
            template:
              '<div><slot name="trigger" /><slot name="title" /><slot /><slot name="actions" :hide="() => {}" /></div>',
          },
          FlotoScrollView: { template: '<div><slot /></div>' },
          ResizableTable: { template: '<div><slot /></div>' },
          ResourceListTitle: { template: '<div />' },
          MTooltip: {
            template: '<slot name="trigger" /><div class="tooltip-content"><slot /></div>',
          },
          MButton: {
            template: '<button @click="$emit(\'click\')"><slot /></button>',
            emits: ['click'],
          },
        },
      },
    })
  }

  beforeEach(() => {
    wrapper = createWrapper()
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with drawer closed', () => {
    expect(wrapper.vm.isOpen).toBe(false)
  })

  it('shows errors count in title area', () => {
    wrapper = createWrapper({
      errors: [
        { id: 1, name: 'user1', subject: 'User 1', message: 'Cannot delete' },
        { id: 2, name: 'user2', subject: 'User 2', message: 'In use' },
      ],
    })
    expect(wrapper.vm.errors.length).toBe(2)
  })

  it('renders all error rows in tbody', () => {
    const errors = [
      { id: 1, name: 'user1', subject: 'User 1', message: 'Error 1' },
      { id: 2, name: 'user2', subject: 'User 2', message: 'Error 2' },
    ]
    wrapper = createWrapper({ errors })
    expect(wrapper.findAll('tbody tr').length).toBe(errors.length)
  })

  it('truncates a long error message and shows it in full in a tooltip', () => {
    const message =
      "'Allow to Delegate Approval/Mark Leave for Team' must be enabled to enable 'Allow to Configure Work Delegation for Team'"
    wrapper = createWrapper({ errors: [{ id: 1, name: 'user1', subject: 'User 1', message }] })
    const cell = wrapper.findAll('tbody td.text-ellipsis').at(-1)
    expect(cell.text()).toBe(message)
    expect(wrapper.find('.tooltip-content').text()).toBe(message)
  })

  it('accepts moduleName prop', () => {
    wrapper = createWrapper({ moduleName: 'requester' })
    expect(wrapper.props('moduleName')).toBe('requester')
  })

  it('accepts empty errors array', () => {
    expect(wrapper.props('errors')).toEqual([])
  })
})
