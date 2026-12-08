/**
 * Test type: Component
 * Covers: modules/asset-management/components/asset-movement-detail/detail-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, ref, markRaw } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: () => ({
    sidebarWidth: ref(440),
    activePanel: ref('properties'),
    isResizing: ref(false),
    startResize: vi.fn(),
    setActivePanel: vi.fn(),
  }),
}))
vi.mock('@/components/resize-handle.vue', () => ({
  default: { name: 'ResizeHandle', template: '<div />' },
}))
vi.mock('@/modules/asset-management/components/asset-movement-detail/header-v2.vue', () => ({
  default: { name: 'HeaderV2', props: ['editDisabled', 'disabled'], template: '<div />' },
}))
vi.mock('@/modules/asset-management/components/asset-movement-detail/primary-row-v2.vue', () => ({
  default: { name: 'PrimaryRowV2', props: ['approval'], template: '<div />' },
}))
vi.mock('@/modules/asset-management/components/asset-movement-detail/sidebar-v2/index.vue', () => ({
  default: {
    name: 'SidebarV2',
    props: [
      'attachmentsDisabled',
      'isDraft',
      'isTransferReceived',
      'isApproval',
      'disabled',
      'statusEditable',
    ],
    template: '<div />',
  },
}))

vi.mock(
  '@/modules/asset-management/components/asset-movement-detail/transfer-stages-v2.vue',
  () => ({
    default: { name: 'AssetTransferStagesV2', template: '<div class="stages" />' },
  })
)

import DetailV2 from '@/modules/asset-management/components/asset-movement-detail/detail-v2.vue'

const TabBody = markRaw({
  name: 'TabBody',
  props: ['disabled', 'isApproval'],
  template: '<div class="tab-body" />',
})

function mountDetail({ resource = {}, slots = {}, ...props } = {}) {
  return mount(DetailV2, {
    slots,
    props: {
      resource: { id: 1, name: 'AM-1', movementType: 'send_to_repair', ...resource },
      moduleName: 'asset_movement',
      updateApi: vi.fn(),
      allowedTabs: [{ id: 'assets', name: 'Assets' }],
      activeTabKey: 'assets',
      tabComponent: TabBody,
      ...props,
    },
  })
}

describe('AssetMovementDetailV2', () => {
  it('shows the transfer stage bar only for asset transfers', () => {
    expect(mountDetail().find('.stages').exists()).toBe(false)
    expect(
      mountDetail({ resource: { movementType: 'asset_transfer' } })
        .find('.stages')
        .exists()
    ).toBe(true)
  })

  it('leads the remark card with the creator and created time', () => {
    const wrapper = mountDetail({ resource: { createdById: 9, createdTime: 100 } })
    expect(wrapper.find('.dv2-desc-header').text()).toContain('created_at_ago')
    expect(wrapper.find('.dv2-desc-text').exists()).toBe(false)
  })

  it('shows the attachment count in the remark header', () => {
    const wrapper = mountDetail({ resource: { fileAttachments: [{}, {}] } })
    expect(wrapper.find('.dv2-desc-attachments').text()).toBe('2')
  })

  it('passes status editability to the header and sidebar', () => {
    const wrapper = mountDetail({ statusEditable: true })
    expect(wrapper.findComponent({ name: 'SidebarV2' }).props('statusEditable')).toBe(true)
  })

  it('renders the remark above the tabs', () => {
    const wrapper = mountDetail({ resource: { remark: '<p>Fan broken</p>' } })
    expect(wrapper.find('.dv2-desc-text').html()).toContain('Fan broken')
  })

  it('replaces only the tabs with the approval tabs slot, keeping the stage bar above, as change does', () => {
    let slotProps
    const wrapper = mountDetail({
      resource: { movementType: 'asset_transfer' },
      slots: {
        tabs: (p) => {
          slotProps = p
          return h('div', { class: 'approval-tabs' })
        },
      },
    })
    expect(wrapper.find('.approval-tabs').exists()).toBe(true)
    expect(wrapper.find('.stages').exists()).toBe(true)
    expect(wrapper.find('.tab-body').exists()).toBe(false)
    expect(slotProps.getAffixContainer()).toBe(wrapper.find('.detail-v2-left-scroll').element)
  })

  it('gates tabs on tabsDisabled, not on the completed/cancelled state', () => {
    const tab = mountDetail({ disabled: true, tabsDisabled: false }).findComponent(TabBody)
    expect(tab.props('disabled')).toBeFalsy()
    const locked = mountDetail({ tabsDisabled: true }).findComponent(TabBody)
    expect(locked.props('disabled')).toBe(true)
  })

  // The requester sits in the meta row with the other fields, not in a band of its own.
  it('hands the approval to the meta row only on the approval screen', () => {
    const row = (p) => mountDetail(p).findComponent({ name: 'PrimaryRowV2' })
    expect(row({ approval: { createdById: 4 } }).props('approval')).toBeUndefined()
    expect(row({ isApproval: true, approval: { createdById: 4 } }).props('approval')).toEqual({
      createdById: 4,
    })
    expect(mountDetail({ isApproval: true, approval: { createdById: 4 } }).text()).not.toContain(
      'approval_requester'
    )
  })

  it('locks attachments when the record is closed or not editable', () => {
    const sidebar = (p) => mountDetail(p).findComponent({ name: 'SidebarV2' })
    expect(sidebar({}).props('attachmentsDisabled')).toBe(false)
    expect(sidebar({ editDisabled: true }).props('attachmentsDisabled')).toBe(true)
    expect(sidebar({ disabled: true }).props('attachmentsDisabled')).toBe(true)
  })

  it('emits tab changes to the host', async () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.localActiveTabKey = 'vendor'
    expect(wrapper.emitted('update:activeTabKey')[0]).toEqual(['vendor'])
  })

  it('renders no guided tour', () => {
    expect(mountDetail().findComponent({ name: 'GuidedTour' }).exists()).toBe(false)
  })
})
