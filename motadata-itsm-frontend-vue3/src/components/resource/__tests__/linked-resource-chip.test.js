import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@modules/project/helpers/status', () => ({
  default: () => [{ id: 'planning', text: 'Planning', color: 'blue' }],
}))

const mockFetchStatus = vi.fn()
vi.mock('@/state/status/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useStatusComputed: () => ({
      requestStatus: ref([{ id: 1, name: 'Open', color: 'yellow' }]),
      changeStatus: ref([{ id: 7, name: 'Approved', color: 'green' }]),
    }),
    useStatusMethods: () => ({ fetch: mockFetchStatus }),
  }
})
vi.mock('@/state/priority/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePriorityComputed: () => ({ priorities: ref([{ id: 3, name: 'High', color: 'red' }]) }),
  }
})

import LinkedResourceChip from '../linked-resource-chip.vue'
import ResourceLinkWrapper from '../resource-link-wrapper.vue'

const HoverCardStub = {
  name: 'HoverCard',
  template:
    '<div class="stub-HoverCard"><slot name="trigger" /><div class="popover-content"><slot name="content" /></div></div>',
}

const REQUEST = {
  name: 'INC-1',
  subject: 'Printer down',
  requesterId: 4,
  createdAt: 100,
  statusId: 1,
  priorityId: 3,
}

function mountChip(props = {}) {
  return mount(LinkedResourceChip, {
    props: { resource: REQUEST, ...props },
    global: { stubs: { HoverCard: HoverCardStub, ResourceLinkWrapper: true } },
  })
}

describe('LinkedResourceChip', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the id and subject on the chip', () => {
    const text = mountChip().text()
    expect(text).toContain('INC-1')
    expect(text).toContain('Printer down')
  })

  it('renders a plain span when no link is given', () => {
    expect(mountChip().findComponent(ResourceLinkWrapper).exists()).toBe(false)
  })

  it('wraps the chip in ResourceLinkWrapper opening a new tab when a link is given', () => {
    const link = { name: 'ticket.view' }
    const wrapper = mountChip({ link })
    const wrap = wrapper.findComponent(ResourceLinkWrapper)
    expect(wrap.exists()).toBe(true)
    expect(wrap.props('link')).toEqual(link)
    expect(wrap.props('openInNewTab')).toBe(true)
  })

  it('previews requester, created date, status and priority on hover', () => {
    const content = mountChip().find('.popover-content')
    expect(content.findComponent({ name: 'FlotoUserDrawer' }).attributes('user-id')).toBe('4')
    expect(content.text()).toContain('dt:100')
    expect(content.text()).toContain('Open')
    expect(content.text()).toContain('High')
  })

  it('hides preview rows whose data is missing', () => {
    const content = mountChip({ resource: { name: 'INC-2', subject: 'x' } }).find(
      '.popover-content'
    )
    expect(content.text()).not.toContain('requester')
    expect(content.text()).not.toContain('created_on')
    expect(content.text()).not.toContain('status')
    expect(content.text()).not.toContain('priority')
  })

  it('fetches and resolves status from the linked module list', () => {
    const wrapper = mountChip({ moduleName: 'change', resource: { ...REQUEST, statusId: 7 } })
    expect(mockFetchStatus).toHaveBeenCalledWith('change')
    expect(wrapper.find('.popover-content').text()).toContain('Approved')
  })

  it('resolves a project status from projectStatus without fetching', () => {
    const wrapper = mountChip({
      moduleName: 'project',
      resource: { name: 'PRJ-1', subject: 'p', projectStatus: 'planning' },
    })
    expect(mockFetchStatus).not.toHaveBeenCalled()
    expect(wrapper.find('.popover-content').text()).toContain('Planning')
  })

  it('renders through the shared HoverCard, flush, below-left', () => {
    const card = mount(LinkedResourceChip, {
      props: { resource: REQUEST },
      global: { stubs: { ResourceLinkWrapper: true } },
    }).findComponent({ name: 'HoverCard' })
    expect(card.props('placement')).toBe('bottomLeft')
    expect(card.props('flush')).toBe(true)
  })

  it('defaults to the request module and the ticket icon', () => {
    const wrapper = mountChip()
    expect(mockFetchStatus).toHaveBeenCalledWith('request')
    expect(wrapper.findComponent({ name: 'MIcon' }).attributes('name')).toBe('lucide-ticket')
  })
})
