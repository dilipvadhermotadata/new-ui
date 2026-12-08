/**
 * Test type: Component
 * Covers: modules/asset/components/detail/detail-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockLayout = {
  sidebarWidth: ref(444),
  activePanel: ref('properties'),
  isResizing: ref(false),
  startResize: vi.fn(),
  setActivePanel: vi.fn(),
}
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: () => mockLayout,
}))

vi.mock('@/composables/keyboard/useDetailShortcuts.js', () => ({
  useDetailShortcuts: vi.fn(),
}))
import { useDetailShortcuts } from '@/composables/keyboard/useDetailShortcuts.js'

vi.mock('@/modules/asset/components/detail/header-v2.vue', () => ({
  default: {
    name: 'HeaderV2',
    props: ['resource', 'moduleName', 'disabled'],
    emits: ['edit', 'relation-added'],
    template: '<div class="stub-HeaderV2" />',
  },
}))
vi.mock('@/modules/asset/components/detail/primary-row-v2.vue', () => ({
  default: {
    name: 'PrimaryRowV2',
    props: [
      'resource',
      'moduleName',
      'disabled',
      'isApproval',
      'approval',
      'eoslData',
      'updateApi',
      'pendingApprovalCount',
    ],
    template: '<div class="stub-PrimaryRowV2" />',
  },
}))
vi.mock('@/modules/asset/components/detail/sidebar-v2/index.vue', () => ({
  default: {
    name: 'AssetSidebarV2',
    props: [
      'resource',
      'moduleName',
      'disabled',
      'isApproval',
      'approval',
      'access',
      'updateApi',
      'hiddenFields',
      'isRequiredFn',
      'singleFieldRulesStateFn',
      'activePanel',
      'sidebarWidth',
      'isResizing',
    ],
    template: '<div class="stub-AssetSidebarV2" />',
  },
}))

const MTabPaneStub = {
  name: 'MTabPane',
  props: ['key'],
  template: '<div class="stub-MTabPane"><slot name="tab" /></div>',
}
const MTabStub = {
  name: 'MTab',
  props: ['activeKey'],
  emits: ['update:activeKey'],
  template: '<div class="stub-MTab"><slot /></div>',
}
// The global FlotoDrawerForm stub declares no props, so `:open` lands as a
// fallthrough attr rather than a tracked prop — override it locally.
const FlotoDrawerFormStub = { name: 'FlotoDrawerForm', props: ['open'], template: '<div />' }

import DetailV2 from '@/modules/asset/components/detail/detail-v2.vue'

const EditAssetPopoverStub = {
  name: 'EditAssetPopover',
  props: ['open'],
  emits: ['update:open'],
  template: '<div />',
}

function mountDetail(props = {}, slots = {}, provide = {}) {
  return mount(DetailV2, {
    slots,
    props: {
      resource: { id: 1, name: 'AST-1' },
      updateApi: vi.fn(),
      tabs: [
        { id: 'property', name: 'Property' },
        { id: 'relations', name: 'Relations', count: 3 },
      ],
      activeTabKey: 'property',
      ...props,
    },
    global: {
      stubs: {
        MTabPane: MTabPaneStub,
        MTab: MTabStub,
        FlotoDrawerForm: FlotoDrawerFormStub,
        EditAssetPopover: EditAssetPopoverStub,
      },
      provide,
    },
  })
}

describe('AssetDetailV2', () => {
  it('shows no count on any tab, even one that carries a count', () => {
    const wrapper = mountDetail()
    expect(wrapper.findAll('.detail-v2-tab-count')).toHaveLength(0)
    expect(wrapper.text()).not.toContain('3')
  })

  it('binds the active tab key and emits update:activeTabKey through v-model', () => {
    const wrapper = mountDetail({ activeTabKey: 'relations' })
    const tab = wrapper.findComponent({ name: 'MTab' })
    expect(tab.props('activeKey')).toBe('relations')
    tab.vm.$emit('update:activeKey', 'property')
    expect(wrapper.emitted('update:activeTabKey')).toEqual([['property']])
  })

  it('resets the left scroll column back to the top', async () => {
    const wrapper = mountDetail()
    const scroller = wrapper.find('.detail-v2-left-scroll')
    scroller.element.scrollTop = 250
    wrapper.vm.resetScrollPosition()
    expect(scroller.element.scrollTop).toBe(0)
  })

  it('resets scroll again when the active tab prop changes', async () => {
    const wrapper = mountDetail({ activeTabKey: 'property' })
    const scroller = wrapper.find('.detail-v2-left-scroll')
    scroller.element.scrollTop = 100
    await wrapper.setProps({ activeTabKey: 'relations' })
    expect(scroller.element.scrollTop).toBe(0)
  })

  it('forwards resource/moduleName/disabled and layout state to the sidebar', () => {
    const wrapper = mountDetail({ moduleName: 'cmdb', disabled: true })
    const sidebar = wrapper.findComponent({ name: 'AssetSidebarV2' })
    expect(sidebar.props('moduleName')).toBe('cmdb')
    expect(sidebar.props('disabled')).toBe(true)
    expect(sidebar.props('sidebarWidth')).toBe(444)
    expect(sidebar.props('activePanel')).toBe('properties')
  })

  it('re-emits relation-added and identifiedAsProblem from the header/sidebar', () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('relation-added', { id: 4 })
    expect(wrapper.emitted('relation-added')).toEqual([[{ id: 4 }]])

    wrapper.findComponent({ name: 'AssetSidebarV2' }).vm.$emit('identifiedAsProblem')
    expect(wrapper.emitted('identifiedAsProblem')).toHaveLength(1)
  })

  it('opens the edit popover from the header pencil', async () => {
    const wrapper = mountDetail({
      resource: { id: 1, displayName: 'Old name', description: 'd', fileAttachments: [] },
    })
    const popover = wrapper.findComponent({ name: 'EditAssetPopover' })
    expect(popover.props('open')).toBe(false)
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(popover.props('open')).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).exists()).toBe(false)
  })

  it('opens the same popover from the sidebar expand icon', async () => {
    const wrapper = mountDetail({ resource: { id: 1, displayName: 'A' } })
    wrapper.findComponent({ name: 'AssetSidebarV2' }).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'EditAssetPopover' }).props('open')).toBe(true)
  })

  it('hands both entry points to the form-rules edit when rules exist', async () => {
    const handleShowEditFormModal = vi.fn()
    const resource = { id: 1, displayName: 'A' }
    const wrapper = mountDetail(
      { resource },
      {},
      {
        formRulesContext: { hasAssetFormRules: true, fieldRulesState: {}, handleShowEditFormModal },
      }
    )
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('edit')
    wrapper.findComponent({ name: 'AssetSidebarV2' }).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(handleShowEditFormModal).toHaveBeenCalledTimes(2)
    expect(wrapper.findComponent({ name: 'EditAssetPopover' }).props('open')).toBe(false)
  })

  it('closes the edit popover when it asks to', async () => {
    const wrapper = mountDetail({ resource: { id: 1, displayName: 'A' } })
    const popover = wrapper.findComponent({ name: 'EditAssetPopover' })
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(popover.props('open')).toBe(true)
    popover.vm.$emit('update:open', false)
    await wrapper.vm.$nextTick()
    expect(popover.props('open')).toBe(false)
  })

  describe('tabs slot', () => {
    it('renders the built-in tab bar and the default slot body when no tabs slot is given', () => {
      const wrapper = mountDetail({}, { default: '<div class="tab-body">body</div>' })
      expect(wrapper.find('.stub-MTab').exists()).toBe(true)
      expect(wrapper.find('.detail-v2-tab-content .tab-body').exists()).toBe(true)
    })

    it('replaces both the tab bar and the body with a provided tabs slot', () => {
      const wrapper = mountDetail(
        {},
        {
          default: '<div class="tab-body">body</div>',
          tabs: '<div class="approval-tabs">approval</div>',
        }
      )
      expect(wrapper.find('.approval-tabs').exists()).toBe(true)
      expect(wrapper.find('.stub-MTab').exists()).toBe(false)
      expect(wrapper.find('.tab-body').exists()).toBe(false)
    })

    // The replacement strip pins itself to the scroll column, not the window.
    it('hands the tabs slot an affix container that resolves to the left scroll column', () => {
      let slotProps
      const wrapper = mountDetail(
        {},
        {
          tabs: (props) => {
            slotProps = props
            return h('div', { class: 'approval-tabs' })
          },
        }
      )
      expect(typeof slotProps.getAffixContainer).toBe('function')
      expect(slotProps.getAffixContainer()).toBe(wrapper.find('.detail-v2-left-scroll').element)
    })
  })

  describe('form rules handed to the sidebar', () => {
    const sidebarOf = (fieldRulesState) =>
      mountDetail(
        { resource: { id: 1, displayName: 'A' } },
        {},
        { formRulesContext: { hasAssetFormRules: true, fieldRulesState } }
      ).findComponent({ name: 'AssetSidebarV2' })

    it('treats a field a rule makes mandatory as required', () => {
      const sidebar = sidebarOf({ ipAddress: { mandatory: true }, status: {} })
      expect(sidebar.props('isRequiredFn')('ipAddress')).toBe(true)
      expect(sidebar.props('isRequiredFn')('status')).toBe(false)
      expect(sidebar.props('isRequiredFn')('unknown')).toBe(false)
    })

    it('hides the fields a rule hides', () => {
      const sidebar = sidebarOf({ ipAddress: { hide: true }, status: { hide: false } })
      expect(sidebar.props('hiddenFields')).toEqual(['ipAddress'])
    })

    it('ignores rule state when the module has no form rules', () => {
      const sidebar = mountDetail(
        { resource: { id: 1 } },
        {},
        {
          formRulesContext: {
            hasAssetFormRules: false,
            fieldRulesState: { ip: { mandatory: true } },
          },
        }
      ).findComponent({ name: 'AssetSidebarV2' })
      expect(sidebar.props('isRequiredFn')('ip')).toBe(false)
      expect(sidebar.props('hiddenFields')).toEqual([])
    })
  })
})

describe('DetailV2 (asset) — tour', () => {
  it('renders the tour in its detail variant', () => {
    const tour = mountDetail().findComponent({ name: 'GuidedTour' })
    expect(tour.exists()).toBe(true)
    expect(tour.props('variant') ?? tour.attributes('variant')).toBe('detail')
  })
})

// Archive, scenario and the copy keys act on the asset, so approval registers nothing.
describe('AssetDetailV2 — approval shortcuts', () => {
  it('registers the detail shortcuts on a regular detail page', () => {
    useDetailShortcuts.mockClear()
    mountDetail({ moduleName: 'asset_hardware' })
    expect(useDetailShortcuts).toHaveBeenCalledWith(
      expect.objectContaining({ scope: 'asset-detail', moduleName: 'asset_hardware' })
    )
  })

  it('registers no detail shortcuts inside the approval screen', () => {
    useDetailShortcuts.mockClear()
    mountDetail({ moduleName: 'asset_hardware', isApproval: true })
    expect(useDetailShortcuts).not.toHaveBeenCalled()
  })
})

describe('AssetDetailV2 — approval sidebar access', () => {
  it('forwards sidebarAccess to the sidebar as access', () => {
    const access = { panels: ['properties', 'attachments'] }
    const wrapper = mountDetail({ isApproval: true, sidebarAccess: access })
    expect(wrapper.findComponent({ name: 'AssetSidebarV2' }).props('access')).toEqual(access)
    expect(mountDetail().findComponent({ name: 'AssetSidebarV2' }).props('access')).toBeUndefined()
  })
})
