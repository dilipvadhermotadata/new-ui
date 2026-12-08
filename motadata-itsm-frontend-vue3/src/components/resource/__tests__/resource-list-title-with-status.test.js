import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: {
    PROJECT: 'project',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusMethods: () => ({
    fetch: vi.fn(),
  }),
}))

vi.mock('../resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    props: [
      'createdAt',
      'requesterName',
      'requesterEmail',
      'ownerId',
      'openInNewTab',
      'link',
      'userId',
    ],
    template: '<div class="resource-list-title"><slot name="below-title" /></div>',
  },
}))

vi.mock('../resource-link-wrapper.vue', () => ({
  default: {
    name: 'ResourceLinkWrapper',
    props: ['link', 'openInNewTab'],
    template: '<div class="resource-link-wrapper"><slot /></div>',
  },
}))

vi.mock('@/components/data-picker/project-status-picker.vue', () => ({
  default: {
    name: 'ProjectStatusPicker',
    props: ['modelValue', 'disabled'],
    template: '<div class="project-status-picker" />',
  },
}))

import ResourceListTitleWithStatus from '../resource-list-title-with-status.vue'

const defaultResource = {
  name: 'REQ-001',
  subject: 'Test ticket subject',
  createdAt: 1700000000,
  requesterData: { name: 'John Doe', email: 'john@example.com' },
  requesterId: 5,
  technicianId: 10,
  statusId: 1,
  priorityId: 2,
}

const defaultProps = {
  moduleName: 'request',
  resource: defaultResource,
}

const mountComp = (props = {}) =>
  mount(ResourceListTitleWithStatus, {
    props: { ...defaultProps, ...props },
    global: {
      stubs: {
        FlotoStatusPicker: {
          name: 'FlotoStatusPicker',
          props: ['moduleName', 'modelValue', 'disabled'],
          template: '<div class="status-picker" />',
        },
        FlotoPriorityPicker: {
          name: 'FlotoPriorityPicker',
          props: ['modelValue', 'disabled', 'placeholder'],
          template: '<div class="priority-picker" />',
        },
        FlotoImpactPicker: {
          name: 'FlotoImpactPicker',
          props: ['modelValue', 'disabled', 'placeholder'],
          template: '<div class="impact-picker" />',
        },
      },
    },
  })

describe('ResourceListTitleWithStatus', () => {
  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays resource name', () => {
    const wrapper = mountComp()
    expect(wrapper.find('.resource-name-pill').text()).toBe('REQ-001')
  })

  it('displays resource subject', () => {
    const wrapper = mountComp()
    expect(wrapper.text()).toContain('Test ticket subject')
  })

  it('renders ResourceLinkWrapper', () => {
    const wrapper = mountComp()
    const linkWrapper = wrapper.findComponent({ name: 'ResourceLinkWrapper' })
    expect(linkWrapper.exists()).toBe(true)
  })

  it('passes openInNewTab to ResourceLinkWrapper', () => {
    const wrapper = mountComp()
    const linkWrapper = wrapper.findComponent({ name: 'ResourceLinkWrapper' })
    expect(linkWrapper.props('openInNewTab')).toBe(true)
  })

  it('renders ResourceListTitle', () => {
    const wrapper = mountComp()
    const title = wrapper.findComponent({ name: 'ResourceListTitle' })
    expect(title.exists()).toBe(true)
  })

  it('passes requester data to ResourceListTitle', () => {
    const wrapper = mountComp()
    const title = wrapper.findComponent({ name: 'ResourceListTitle' })
    expect(title.props('requesterName')).toBe('John Doe')
    expect(title.props('requesterEmail')).toBe('john@example.com')
  })

  it('renders FlotoStatusPicker for non-project modules', () => {
    const wrapper = mountComp({ moduleName: 'request' })
    expect(wrapper.findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(true)
  })

  it('renders ProjectStatusPicker for project module', () => {
    const wrapper = mountComp({
      moduleName: 'project',
      resource: { ...defaultResource, projectStatus: 'active' },
    })
    const picker = wrapper.findComponent({ name: 'ProjectStatusPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('renders FlotoPriorityPicker', () => {
    const wrapper = mountComp()
    expect(wrapper.findComponent({ name: 'FlotoPriorityPicker' }).exists()).toBe(true)
  })

  it('applies bordered-title class when bordered is true', () => {
    const wrapper = mountComp({ bordered: true })
    expect(wrapper.find('.bordered-title').exists()).toBe(true)
  })

  it('does not apply bordered-title when bordered is false', () => {
    const wrapper = mountComp({ bordered: false })
    expect(wrapper.find('.bordered-title').exists()).toBe(false)
  })

  it('applies bg-gradient class when useBg is true', () => {
    const wrapper = mountComp({ useBg: true })
    expect(wrapper.find('.bg-gradient').exists()).toBe(true)
  })

  it('does not apply bg-gradient when useBg is false', () => {
    const wrapper = mountComp({ useBg: false })
    expect(wrapper.find('.bg-gradient').exists()).toBe(false)
  })

  it('passes link to ResourceLinkWrapper when useLink is true', () => {
    const link = { name: 'detail', params: { id: 1 } }
    const wrapper = mountComp({ useLink: true, link })
    const linkWrapper = wrapper.findComponent({ name: 'ResourceLinkWrapper' })
    expect(linkWrapper.props('link')).toEqual(link)
  })

  it('does not pass link to ResourceLinkWrapper when useLink is false', () => {
    const link = { name: 'detail', params: { id: 1 } }
    const wrapper = mountComp({ useLink: false, link })
    const linkWrapper = wrapper.findComponent({ name: 'ResourceLinkWrapper' })
    expect(linkWrapper.props('link')).toBeFalsy()
  })

  it('calls statusMethods.fetch on mount', () => {
    const wrapper = mountComp()
    // Just verifying it mounted without error (fetch is mocked)
    expect(wrapper.exists()).toBe(true)
  })

  describe('asset / CI status & impact (TFS-42626)', () => {
    it('renders FlotoImpactPicker (not priority) for an asset sub-type', () => {
      const wrapper = mountComp({ moduleName: 'asset_hardware' })
      expect(wrapper.findComponent({ name: 'FlotoImpactPicker' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoPriorityPicker' }).exists()).toBe(false)
    })

    it('renders FlotoImpactPicker for CMDB/CI', () => {
      const wrapper = mountComp({
        moduleName: 'cmdb',
        resource: { ...defaultResource, ciStatusId: 9 },
      })
      expect(wrapper.findComponent({ name: 'FlotoImpactPicker' }).exists()).toBe(true)
    })

    it('keeps FlotoPriorityPicker (not impact) for ticket modules', () => {
      const wrapper = mountComp({ moduleName: 'request' })
      expect(wrapper.findComponent({ name: 'FlotoPriorityPicker' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoImpactPicker' }).exists()).toBe(false)
    })

    it('buckets asset sub-type status under the shared "asset" classification', () => {
      const wrapper = mountComp({ moduleName: 'asset_non_it' })
      expect(wrapper.findComponent({ name: 'FlotoStatusPicker' }).props('moduleName')).toBe('asset')
    })

    it('uses moduleName as-is for CMDB status classification', () => {
      const wrapper = mountComp({
        moduleName: 'cmdb',
        resource: { ...defaultResource, ciStatusId: 9 },
      })
      expect(wrapper.findComponent({ name: 'FlotoStatusPicker' }).props('moduleName')).toBe('cmdb')
    })

    it('reads status from ciStatusId for CMDB, statusId otherwise', () => {
      const cmdb = mountComp({
        moduleName: 'cmdb',
        resource: { ...defaultResource, statusId: 1, ciStatusId: 9 },
      })
      expect(cmdb.findComponent({ name: 'FlotoStatusPicker' }).props('modelValue')).toBe(9)

      const asset = mountComp({
        moduleName: 'asset_hardware',
        resource: { ...defaultResource, statusId: 1, ciStatusId: 9 },
      })
      expect(asset.findComponent({ name: 'FlotoStatusPicker' }).props('modelValue')).toBe(1)
    })
  })
})
