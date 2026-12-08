import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div />',
    props: ['modelValue', 'moduleName', 'subModuleName', 'operators', 'qualificationOptions'],
  },
}))

vi.mock('@components/action/action-list.vue', () => ({
  default: {
    name: 'ActionList',
    template: '<div />',
    props: [
      'modelValue',
      'moduleName',
      'actionOptions',
      'useDescription',
      'showLabels',
      'useEmailContent',
      'useSmsContent',
    ],
  },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import IncomingEmailRuleItem from '../incoming-email-rule-item.vue'

const makeItem = (overrides = {}) => ({
  enabled: true,
  qualifications: { groups: [], operators: [] },
  actions: [],
  ...overrides,
})

describe('IncomingEmailRuleItem', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(IncomingEmailRuleItem, {
      props: {
        item: makeItem(),
        qualificationOptions: [],
        actionOptions: [],
        remove: vi.fn(),
        moduleName: 'request',
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls remove function when delete link is clicked', async () => {
    const remove = vi.fn()
    const wrapper = shallowMount(IncomingEmailRuleItem, {
      props: {
        item: makeItem(),
        qualificationOptions: [],
        actionOptions: [],
        remove,
        moduleName: 'request',
      },
    })
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.trigger('click.prevent')
    expect(remove).toHaveBeenCalled()
  })

  it('passes qualificationOptions down to QualificationList', () => {
    const qualificationOptions = [{ text: 'Status', value: 'status' }]
    const wrapper = shallowMount(IncomingEmailRuleItem, {
      props: {
        item: makeItem(),
        qualificationOptions,
        actionOptions: [],
        remove: vi.fn(),
        moduleName: 'request',
      },
    })
    const qualList = wrapper.findComponent({ name: 'QualificationList' })
    expect(qualList.props('qualificationOptions')).toEqual(qualificationOptions)
  })

  it('passes actionOptions down to ActionList', () => {
    const actionOptions = [{ text: 'Assign', value: 'assign' }]
    const wrapper = shallowMount(IncomingEmailRuleItem, {
      props: {
        item: makeItem(),
        qualificationOptions: [],
        actionOptions,
        remove: vi.fn(),
        moduleName: 'request',
      },
    })
    const actionList = wrapper.findComponent({ name: 'ActionList' })
    expect(actionList.props('actionOptions')).toEqual(actionOptions)
  })
})
