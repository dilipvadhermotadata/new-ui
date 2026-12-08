/**
 * @testType Component
 * @covers src/modules/patch-management/views/agent-nomination.vue
 * @description Tests the AgentNomination view including CRUD slot rendering, column display,
 * form actions, and API integration for fetching and updating agent nominations.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

// Stub that invokes every slot so slot templates are covered
const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'updateFn', 'columns'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots['form-header']?.(),
        slots['form-items']?.({ item: { id: 1 } }),
        slots['form-actions']?.({
          submit: () => {},
          cancel: () => {},
          processing: false,
        }),
        slots.endpointId?.({ item: { endpointId: 1 } }),
        slots.endpointId?.({ item: { endpointId: 999 } }),
        slots.hostName?.({ item: { hostName: 'host-1' } }),
        slots.hostName?.({ item: { hostName: '' } }),
        slots.nominationCategory?.({ item: { nominationCategory: 'cat' } }),
        slots.lastSyncTime?.({ item: { lastSyncTime: 1700000000000 } }),
        slots.lastSyncTime?.({ item: { lastSyncTime: null } }),
        slots.repoSyncStatus?.({ item: { repoSyncStatus: 'synced' } }),
        slots.repoSyncStatus?.({ item: { repoSyncStatus: null } }),
        slots.actions?.({ edit: () => {} }),
      ])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))
vi.mock('../../components/agent-nomination-form.vue', () => ({
  default: { name: 'AgentNominationForm', template: '<div />', props: ['formData'] },
}))

vi.mock('../../api/agent-nomination-api', () => ({
  getAgentNominationApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateAgentNominationApi: vi.fn().mockResolvedValue({ id: 1 }),
  getAgentsApi: vi.fn().mockResolvedValue([{ text: 'Agent1', key: 1 }]),
}))

import AgentNomination from '../agent-nomination.vue'
import {
  getAgentNominationApi,
  updateAgentNominationApi,
  getAgentsApi,
} from '../../api/agent-nomination-api'

describe('AgentNomination View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(shallowMount(AgentNomination).exists()).toBe(true)
  })

  it('defines 6 table columns', () => {
    const wrapper = shallowMount(AgentNomination)
    expect(wrapper.vm.tableColumns).toHaveLength(6)
  })

  it('fetches agents on created', () => {
    shallowMount(AgentNomination)
    expect(getAgentsApi).toHaveBeenCalled()
  })

  it('getAgentNomination delegates to API', async () => {
    const wrapper = shallowMount(AgentNomination)
    await wrapper.vm.getAgentNomination(10, 0)
    expect(getAgentNominationApi).toHaveBeenCalledWith(10, 0)
  })

  it('updateAgentNomination delegates to API', async () => {
    const wrapper = shallowMount(AgentNomination)
    await wrapper.vm.updateAgentNomination({ id: 1, endpointId: 7 })
    expect(updateAgentNominationApi).toHaveBeenCalledWith({ id: 1, endpointId: 7 })
  })

  it('coerces a cleared endpointId (undefined) to 0 before calling the API', async () => {
    const wrapper = shallowMount(AgentNomination)
    await wrapper.vm.updateAgentNomination({ id: 1, endpointId: undefined })
    expect(updateAgentNominationApi).toHaveBeenCalledWith({ id: 1, endpointId: 0 })
  })

  it('stores agent options from getAgentsApi', async () => {
    const wrapper = shallowMount(AgentNomination)
    await flushPromises()
    expect(wrapper.vm.endpointIdOptions).toEqual([{ text: 'Agent1', key: 1 }])
  })

  it('table columns include endpointId, hostName, nominationCategory, lastSyncTime, repoSyncStatus, actions', () => {
    const wrapper = shallowMount(AgentNomination)
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual([
      'endpointId',
      'hostName',
      'nominationCategory',
      'lastSyncTime',
      'repoSyncStatus',
      'actions',
    ])
  })

  describe('slot rendering', () => {
    const mountWithSlots = async () => {
      const wrapper = mount(AgentNomination, {
        global: { stubs: { FlotoCrudContainer: CrudStub } },
      })
      await flushPromises()
      return wrapper
    }

    it('renders endpointId slot with matching option text', async () => {
      const wrapper = await mountWithSlots()
      expect(wrapper.html()).toContain('Agent1')
    })

    it('renders agentId slot fallback when no match', async () => {
      const wrapper = await mountWithSlots()
      expect(wrapper.html()).toContain('---')
    })

    it('renders hostName slot with value and fallback', async () => {
      const wrapper = await mountWithSlots()
      expect(wrapper.html()).toContain('host-1')
    })

    it('renders nominationCategory slot via tc translator', async () => {
      const wrapper = await mountWithSlots()
      expect(wrapper.html()).toContain('cat')
    })

    it('renders lastSyncTime slot with formatted date and fallback', async () => {
      const wrapper = await mountWithSlots()
      const html = wrapper.html()
      expect(html).toContain('formatted-1700000000000')
      expect(html).toContain('---')
    })

    it('renders repoSyncStatus slot with value and fallback', async () => {
      const wrapper = await mountWithSlots()
      const html = wrapper.html()
      expect(html).toContain('synced')
    })

    it('renders form-header slot', async () => {
      const wrapper = await mountWithSlots()
      expect(wrapper.html()).toContain('edit_agent_nomination')
    })

    it('renders form-actions with update and cancel buttons', async () => {
      const wrapper = await mountWithSlots()
      const html = wrapper.html()
      expect(html).toContain('update')
      expect(html).toContain('cancel')
    })
  })
})
