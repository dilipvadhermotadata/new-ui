import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))

const mockSearchTicketsApi = vi.fn().mockResolvedValue({
  items: [
    { id: 1, name: 'REQ-001', subject: 'First' },
    { id: 2, name: 'REQ-002', subject: 'Second' },
  ],
})
const mockMergeRequestApi = vi.fn().mockResolvedValue({})

vi.mock('../../../ticket-api', () => ({
  searchTicketsApi: (...args) => mockSearchTicketsApi(...args),
  mergeRequestApi: (...args) => mockMergeRequestApi(...args),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [] })),
  transformSearchCriteriaForServer: vi.fn(() => ({ operator: 'in' })),
}))

vi.mock('@/components/item-selection-list/ticket-list.vue', () => ({
  default: {
    name: 'TicketSelectionList',
    template:
      '<div class="stub-TicketSelectionList"><slot :selectedItemIds="[]" :reset="() => {}" /></div>',
    props: ['moduleName', 'searchable', 'selectable', 'excludeItemsById', 'fetchFn', 'skipInit'],
    methods: { refresh: vi.fn() },
  },
}))

vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: { name: 'NoteRules', template: '<div class="stub-NoteRules" />', props: ['createFn'] },
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({
    getFields: vi.fn(() => []),
    getQualifiedFields: vi.fn(() => ({})),
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    getSingleTenantPrefrence: vi.fn(() => undefined),
  }),
}))

vi.mock('../../../helpers/check-required-note-field', () => ({
  handleCheckRequiredNoteQualified: vi.fn(() => false),
}))

vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))

import Merge from '../../../components/action-menu-items/merge/merge.vue'

describe('Merge', () => {
  const defaultProps = {
    selectedItemIds: [1, 2],
    moduleName: 'request',
    defautlPrimary: undefined,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(Merge, {
      props: { ...defaultProps, ...props },
      global: {
        renderStubDefaultSlot: false,
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes showDrawer as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('initializes processing as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('computes excludeItemsById from primary and secondary', () => {
    const wrapper = mountComponent()
    wrapper.vm.primary = { id: 1 }
    wrapper.vm.secondary = [{ id: 2 }, { id: 3 }]
    expect(wrapper.vm.excludeItemsById).toEqual([2, 3, 1])
  })

  it('shouldRequireNote returns false when no secondary items', () => {
    const wrapper = mountComponent()
    wrapper.vm.secondary = []
    expect(wrapper.vm.shouldRequireNote).toBe(false)
  })

  it('makePrimary swaps primary and secondary items', () => {
    const wrapper = mountComponent()
    const item1 = Object.freeze({ id: 1, name: 'REQ-001' })
    const item2 = Object.freeze({ id: 2, name: 'REQ-002' })
    wrapper.vm.primary = item1
    wrapper.vm.secondary = Object.freeze([item2])

    wrapper.vm.makePrimary(item2)

    expect(wrapper.vm.primary).toEqual(item2)
    expect(wrapper.vm.secondary).toEqual([item1])
  })

  it('removeSecondary removes item from secondary list', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const item1 = { id: 1, name: 'REQ-001' }
    const item2 = { id: 2, name: 'REQ-002' }
    wrapper.vm.secondary = Object.freeze([item1, item2])

    wrapper.vm.removeSecondary(item1)
    expect(wrapper.vm.secondary).toEqual([item2])
    vi.useRealTimers()
  })

  it('exposes open method', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.open).toBe('function')
  })
})
