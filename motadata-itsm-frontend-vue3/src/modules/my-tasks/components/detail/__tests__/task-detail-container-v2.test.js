import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

const mockGetTaskResourceDetailApi = vi.fn().mockResolvedValue({ id: 10, subject: 'Parent' })

vi.mock('@/modules/ticket/ticket-api', () => ({
  getTaskResourceDetailApi: (...args) => mockGetTaskResourceDetailApi(...args),
}))

const mockIsPortal = ref(false)
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: mockIsPortal,
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}.${action}`, ...opts })),
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
  },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import TaskDetailContainerV2 from '../task-detail-container-v2.vue'
import LinkedResourceChip from '@/components/resource/linked-resource-chip.vue'

const mountComp = (props = {}) =>
  shallowMount(TaskDetailContainerV2, {
    props: {
      ...props,
    },
  })

describe('TaskDetailContainerV2', () => {
  beforeEach(() => {
    mockGetTaskResourceDetailApi.mockClear()
    mockGetTaskResourceDetailApi.mockResolvedValue({ id: 10, subject: 'Parent' })
  })

  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is TaskDetailContainerV2', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('TaskDetailContainerV2')
  })

  it('relatedResource starts as empty object', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.relatedResource).toEqual({})
  })

  it('relatedResourceType starts as empty string', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.relatedResourceType).toBe('')
  })

  it('calls getTaskResourceDetailApi when resource has parentId', async () => {
    mountComp({
      resource: { id: 1, parentId: 10, moduleName: 'request' },
    })
    await new Promise((r) => setTimeout(r, 20))
    expect(mockGetTaskResourceDetailApi).toHaveBeenCalledWith('request', 10)
  })

  it('does not call api when resource has no parentId', async () => {
    mountComp({ resource: { id: 1, parentId: undefined, moduleName: 'request' } })
    await new Promise((r) => setTimeout(r, 20))
    expect(mockGetTaskResourceDetailApi).not.toHaveBeenCalled()
  })

  it('does not call api when no resource prop', async () => {
    mountComp()
    await new Promise((r) => setTimeout(r, 20))
    expect(mockGetTaskResourceDetailApi).not.toHaveBeenCalled()
  })

  it('sets relatedResource after api call', async () => {
    const wrapper = mountComp({
      resource: { id: 1, parentId: 10, moduleName: 'request' },
    })
    await new Promise((r) => setTimeout(r, 20))
    expect(wrapper.vm.$.setupState.relatedResource).toEqual({ id: 10, subject: 'Parent' })
  })

  it('sets relatedResourceType to moduleName after api call', async () => {
    const wrapper = mountComp({
      resource: { id: 1, parentId: 10, moduleName: 'request' },
    })
    await new Promise((r) => setTimeout(r, 20))
    expect(wrapper.vm.$.setupState.relatedResourceType).toBe('request')
  })

  it('resourceLink is undefined for a module with no detail page', () => {
    const wrapper = mountComp({
      resource: { id: 1, parentId: 10, moduleName: 'asset' },
    })
    expect(wrapper.vm.$.setupState.resourceLink).toBeUndefined()
  })

  it('resourceLink routes a project task to the project view', () => {
    const wrapper = mountComp({
      resource: { id: 1, parentId: 10, moduleName: 'project' },
    })
    expect(wrapper.vm.$.setupState.resourceLink).toEqual({
      name: 'project.view',
      params: { id: 10 },
    })
  })

  it.each(['problem', 'change', 'release'])('resourceLink routes a %s task to ticket view', (m) => {
    const wrapper = mountComp({ resource: { id: 1, parentId: 10, moduleName: m } })
    expect(wrapper.vm.$.setupState.resourceLink).toEqual({
      name: 'ticket.view',
      params: { ticketType: m, id: 10 },
    })
  })

  it('resourceLink returns route for request module', () => {
    const wrapper = mountComp({
      resource: { id: 1, parentId: 10, moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.resourceLink).toBeDefined()
    expect(wrapper.vm.$.setupState.resourceLink.name).toContain('ticket.view')
  })

  describe('linked chip', () => {
    it('renders nothing until relatedResourceType resolves', () => {
      const wrapper = mountComp()
      expect(wrapper.findComponent(LinkedResourceChip).exists()).toBe(false)
    })

    it('passes the parent resource, module and link to LinkedResourceChip once loaded', async () => {
      const parent = { id: 10, name: 'REQ-1', subject: 'Employee onboarding' }
      mockGetTaskResourceDetailApi.mockResolvedValueOnce(parent)
      const wrapper = mountComp({ resource: { id: 1, parentId: 10, moduleName: 'request' } })
      await new Promise((r) => setTimeout(r, 20))
      await wrapper.vm.$nextTick()
      expect(wrapper.text()).toContain('linked')
      const chip = wrapper.findComponent(LinkedResourceChip)
      expect(chip.props('resource')).toEqual(parent)
      expect(chip.props('moduleName')).toBe('request')
      expect(chip.props('link').name).toBe('ticket.view')
    })

    it('passes no link on the portal', async () => {
      mockIsPortal.value = true
      const wrapper = mountComp({ resource: { id: 1, parentId: 10, moduleName: 'request' } })
      await new Promise((r) => setTimeout(r, 20))
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent(LinkedResourceChip).props('link')).toBeUndefined()
      mockIsPortal.value = false
    })
  })
})
