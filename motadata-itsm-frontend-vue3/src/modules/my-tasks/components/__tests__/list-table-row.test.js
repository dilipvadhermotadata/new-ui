import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    resolve: vi.fn((r) => ({ href: '/resolved' })),
  }),
  useRoute: () => ({ params: { id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockIsPortal = vi.hoisted(() => ({ ref: null }))
vi.mock('@state/auth/helpers', async () => {
  const { ref: vueRef } = await import('vue')
  mockIsPortal.ref = mockIsPortal.ref || vueRef(false)
  return {
    useAuthComputed: () => ({ isPortalLogin: mockIsPortal.ref }),
    useAuthMethods: () => ({}),
  }
})

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: ref(false),
    availableModules: ref([]),
  }),
  useLicenseMethods: () => ({}),
}))

vi.mock('@state/location/helpers', () => ({
  useLocationComputed: () => ({ locations: ref([]) }),
  useLocationMethods: () => ({}),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: ref([]) }),
  usePreferenceMethods: () => ({}),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}.${action}`, ...opts })),
  }),
}))

vi.mock('@composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canAssignTask: vi.fn(() => true),
    canUpdateTaskStatus: vi.fn(() => true),
    canUpdateTaskPriority: vi.fn(() => true),
  }),
}))

vi.mock('@filters/datetime', () => ({
  default: vi.fn((v) => `date:${v}`),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<span />' },
}))

vi.mock('@components/table/list-table-custom-field-value.vue', () => ({
  default: { name: 'ListTableCustomFieldValue', template: '<span />' },
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    TASK: 'task',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/utils/get-module-detail-link', () => ({
  getDetailLinkForModule: vi.fn(() => ({ link: { name: 'asset.view' } })),
}))

import ListTableRow from '../list-table-row.vue'

const defaultItem = {
  id: 1,
  subject: 'Test Task',
  name: 'TASK-1',
  owner: 100,
  statusId: 1,
  priorityId: 1,
  taskTypeId: 1,
  technicianId: 2,
  groupId: 3,
  parentId: 10,
  reference: 'REQ-1',
  moduleName: 'request',
  referenceArchived: false,
  startTime: 1000000,
  endTime: 2000000,
  timeRange: { startTime: 1000000, endTime: 2000000 },
  closedAt: null,
  location: null,
}

const mountComp = (props = {}) =>
  shallowMount(ListTableRow, {
    props: {
      index: 0,
      columnWidths: [],
      moduleName: 'task',
      item: defaultItem,
      selectedItemIds: [],
      activeItem: null,
      onRowClick: vi.fn(),
      toggleSelectItem: vi.fn(),
      update: vi.fn().mockResolvedValue({}),
      remove: vi.fn(),
      columns: [{ key: 'subject', name: 'Subject', class: 'text-ellipsis' }],
      ...props,
    },
    global: {
      provide: {
        activeTechniciansContext: { activeTechnicians: [] },
      },
    },
  })

describe('ListTableRow (TableListRow)', () => {
  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is TableListRow', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('TableListRow')
  })

  it('tr has active-item class when item is in selectedItemIds', () => {
    const wrapper = mountComp({ selectedItemIds: [1] })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('tr does not have active-item class when not selected', () => {
    const wrapper = mountComp({ selectedItemIds: [] })
    expect(wrapper.find('tr').classes()).not.toContain('active-item')
  })

  it('renders checkbox td when selectable=true', () => {
    const wrapper = mountComp({ selectable: true })
    expect(wrapper.find('td.checkbox').exists()).toBe(true)
  })

  it('does not render checkbox td when selectable=false', () => {
    const wrapper = mountComp({ selectable: false })
    expect(wrapper.find('td.checkbox').exists()).toBe(false)
  })

  it('calls onRowClick with item when row clicked', async () => {
    const onRowClick = vi.fn()
    const wrapper = mountComp({ onRowClick })
    await wrapper.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(defaultItem)
  })

  it('isReferenceLinkDisabled returns true when disabled=true', () => {
    const wrapper = mountComp({ disabled: true })
    expect(wrapper.vm.$.setupState.isReferenceLinkDisabled({ referenceArchived: false })).toBe(true)
  })

  it('isReferenceLinkDisabled returns true when referenceArchived=true', () => {
    const wrapper = mountComp({ disabled: false })
    expect(wrapper.vm.$.setupState.isReferenceLinkDisabled({ referenceArchived: true })).toBe(true)
  })

  it('isReferenceLinkDisabled returns false when both are false', () => {
    const wrapper = mountComp({ disabled: false })
    expect(wrapper.vm.$.setupState.isReferenceLinkDisabled({ referenceArchived: false })).toBe(
      false
    )
  })

  it('isReferenceLinkDisabled returns true when referenceInStage=true (ACT_011)', () => {
    const wrapper = mountComp({ disabled: false })
    expect(
      wrapper.vm.$.setupState.isReferenceLinkDisabled({
        referenceArchived: false,
        referenceInStage: true,
      })
    ).toBe(true)
  })

  describe('referenceLabel', () => {
    it('appends (archived) suffix when referenceArchived', () => {
      const label = mountComp().vm.$.setupState.referenceLabel({
        reference: 'REQ-1',
        referenceArchived: true,
      })
      expect(label).toBe('REQ-1 (archived)')
    })

    it('returns plain reference when not archived', () => {
      const label = mountComp().vm.$.setupState.referenceLabel({
        reference: 'REQ-1',
        referenceArchived: false,
      })
      expect(label).toBe('REQ-1')
    })
  })

  describe('referenceHref', () => {
    it.each(['request', 'problem', 'change', 'release'])(
      'resolves a ticket route for %s',
      (moduleName) => {
        const href = mountComp().vm.$.setupState.referenceHref({ moduleName, parentId: 10 })
        expect(href).toBe('/resolved')
      }
    )

    it('resolves a project route for project', () => {
      const href = mountComp().vm.$.setupState.referenceHref({
        moduleName: 'project',
        parentId: 10,
      })
      expect(href).toBe('/resolved')
    })

    it.each(['asset_hardware', 'asset_non_it', 'asset_consumable', 'cmdb'])(
      'resolves via getDetailLinkForModule for %s (ACT_008)',
      (moduleName) => {
        const href = mountComp().vm.$.setupState.referenceHref({ moduleName, parentId: 10 })
        expect(href).toBe('/resolved')
      }
    )

    it('returns undefined for an unlinkable module', () => {
      const href = mountComp().vm.$.setupState.referenceHref({
        moduleName: 'knowledge',
        parentId: 10,
      })
      expect(href).toBeUndefined()
    })
  })

  describe('reference column rendering', () => {
    const refColumns = [{ key: 'reference', name: 'Reference' }]

    it('renders an <a> for an enabled asset reference', () => {
      const wrapper = mountComp({
        columns: refColumns,
        item: { ...defaultItem, moduleName: 'asset_hardware', parentId: 10, reference: 'AST-1' },
      })
      const anchor = wrapper.find('a')
      expect(anchor.exists()).toBe(true)
      expect(anchor.attributes('href')).toBe('/resolved')
    })

    it('renders a <span> (no <a>) for an in-stage/archived reference', () => {
      const wrapper = mountComp({
        columns: refColumns,
        item: {
          ...defaultItem,
          moduleName: 'asset_hardware',
          parentId: 10,
          reference: 'AST-1',
          referenceInStage: true,
        },
      })
      expect(wrapper.find('a').exists()).toBe(false)
      expect(wrapper.find('span').text()).toContain('AST-1')
    })
  })

  it('locationName returns --- when item.location is null', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.locationName).toBe('---')
  })

  // ID pill navigates straight to the New Detail UI page — added alongside
  // the existing FlotoTaskDrawer trigger, without changing how the drawer
  // itself opens.
  describe('subject column — ID pill links to the new detail page', () => {
    const subjectColumns = [{ key: 'subject', name: 'Subject' }]

    // The global FlotoLink stub (src/tests/setup.js) declares no props, so
    // `:to` never reaches wrapper.props('to') — override it locally with a
    // stub that declares `to` for real, just for these assertions.
    const mountWithLinkableStub = (props = {}) =>
      shallowMount(ListTableRow, {
        props: {
          index: 0,
          columnWidths: [],
          moduleName: 'task',
          item: defaultItem,
          selectedItemIds: [],
          activeItem: null,
          onRowClick: vi.fn(),
          toggleSelectItem: vi.fn(),
          update: vi.fn().mockResolvedValue({}),
          remove: vi.fn(),
          columns: subjectColumns,
          ...props,
        },
        global: {
          provide: { activeTechniciansContext: { activeTechnicians: [] } },
          stubs: {
            FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
          },
        },
      })

    it('renders a FlotoLink to my-tasks.view carrying the item id', () => {
      const wrapper = mountWithLinkableStub({ disabled: false })
      const link = wrapper.findComponent({ name: 'FlotoLink' })
      expect(link.exists()).toBe(true)
      expect(link.props('to')).toEqual({ name: 'my-tasks.view', params: { id: 1 } })
      expect(link.text()).toContain('TASK-1')
    })

    it('still renders FlotoTaskDrawer for the subject/title trigger, untouched, when not disabled', () => {
      const wrapper = mountComp({ columns: subjectColumns, disabled: false })
      expect(wrapper.findComponent({ name: 'FlotoTaskDrawer' }).exists()).toBe(true)
    })

    it('omits FlotoTaskDrawer when disabled (existing behavior), but the ID pill still links to the detail page', () => {
      const wrapper = mountWithLinkableStub({ disabled: true })
      expect(wrapper.findComponent({ name: 'FlotoTaskDrawer' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoLink' }).props('to')).toEqual({
        name: 'my-tasks.view',
        params: { id: 1 },
      })
    })

    it('links to the portal task view for a requester', () => {
      mockIsPortal.ref.value = true
      const wrapper = mountWithLinkableStub({ disabled: false })
      expect(wrapper.findComponent({ name: 'FlotoLink' }).props('to')).toEqual({
        name: 'support-portal.view-task',
        params: { id: 1 },
      })
      mockIsPortal.ref.value = false
    })
  })
})
