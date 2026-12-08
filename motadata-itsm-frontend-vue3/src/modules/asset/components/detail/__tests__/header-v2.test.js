/**
 * Test type: Component
 * Covers: modules/asset/components/detail/header-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockOpenPanels = { value: [] }
const mockPanelKey = vi.fn((id, moduleName) => `${moduleName}-${id}`)
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({ openPanels: mockOpenPanels, panelKey: mockPanelKey }),
}))

// AddRelationAction pulls in the ticket/asset/purchase/knowledge form trees —
// far more than this component's own behaviour needs — so stub it.
vi.mock('@/components/relation/add-relation-action.vue', () => ({
  default: {
    name: 'AddRelationAction',
    props: ['moduleName', 'subModuleName', 'resourceId', 'disabled'],
    emits: ['added'],
    template: '<div class="stub-AddRelationAction" />',
  },
}))

import HeaderV2 from '@/modules/asset/components/detail/header-v2.vue'

const DetailHeaderV2Stub = {
  name: 'DetailHeaderV2',
  props: ['resource', 'moduleName', 'pillText', 'titleText', 'routeName', 'routeParams'],
  template:
    '<div><slot name="before-title" /><slot name="pill-prefix" /><slot name="codes" /><slot name="actions" /></div>',
}
const MTooltipStub = { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' }
// The global FlotoDot stub declares no props, so `:bg` lands as a fallthrough
// attr rather than a tracked prop — override it locally.
const FlotoDotStub = { name: 'FlotoDot', props: ['bg', 'size'], template: '<span />' }
// The global MIcon stub declares no props either — `:name` needs tracking here.
const MIconStub = { name: 'MIcon', props: ['name', 'size'], template: '<i />' }

function mountHeader(props = {}, slots = {}) {
  return mount(HeaderV2, {
    props: { resource: { id: 1 }, ...props },
    slots,
    global: {
      stubs: {
        DetailHeaderV2: DetailHeaderV2Stub,
        MTooltip: MTooltipStub,
        FlotoDot: FlotoDotStub,
        MIcon: MIconStub,
      },
    },
  })
}

describe('AssetDetailHeaderV2', () => {
  it('uses the asset name/displayName pair for non-cmdb modules', () => {
    const wrapper = mountHeader({
      moduleName: 'asset_hardware',
      resource: { id: 1, name: 'AST-1', displayName: 'Laptop-1' },
    })
    const header = wrapper.findComponent({ name: 'DetailHeaderV2' })
    expect(header.props('pillText')).toBe('AST-1')
    expect(header.props('titleText')).toBe('Laptop-1')
  })

  it('uses the ciName/ciDisplayName pair for cmdb', () => {
    const wrapper = mountHeader({
      moduleName: 'cmdb',
      resource: { id: 1, ciName: 'CI-1', ciDisplayName: 'Router-1' },
    })
    const header = wrapper.findComponent({ name: 'DetailHeaderV2' })
    expect(header.props('pillText')).toBe('CI-1')
    expect(header.props('titleText')).toBe('Router-1')
  })

  it('navigates prev/next and copy-link through the asset route for asset sub-types', () => {
    const header = mountHeader({ moduleName: 'asset_software' }).findComponent({
      name: 'DetailHeaderV2',
    })
    expect(header.props('routeName')).toBe('asset')
    expect(header.props('routeParams')).toEqual({ assetType: 'asset_software' })
  })

  it('navigates prev/next and copy-link through the cmdb route for a CI', () => {
    const header = mountHeader({ moduleName: 'cmdb' }).findComponent({ name: 'DetailHeaderV2' })
    expect(header.props('routeName')).toBe('cmdb')
    expect(header.props('routeParams')).toEqual({ ciType: 'cmdb' })
  })

  it.each([
    ['asset_hardware', 'hardware-asset'],
    ['asset_software', 'software-asset'],
    ['asset_non_it', 'non-it-asset'],
    ['asset_consumable', 'consumable-asset'],
    ['cmdb', 'ci'],
  ])('maps %s to the %s icon', (moduleName, icon) => {
    const wrapper = mountHeader({ moduleName })
    expect(wrapper.findComponent({ name: 'MIcon' }).props('name')).toBe(icon)
  })

  it('colours the agent status dot for active/not_active and omits it otherwise', () => {
    const active = mountHeader({ resource: { id: 1, agentActiveStatus: 'active' } })
    expect(active.findComponent({ name: 'FlotoDot' }).props('bg')).toBe('#6bda7b')

    const notActive = mountHeader({ resource: { id: 1, agentActiveStatus: 'not_active' } })
    expect(notActive.findComponent({ name: 'FlotoDot' }).props('bg')).toBe('#ffe000')

    const none = mountHeader({ resource: { id: 1 } })
    expect(none.findComponent({ name: 'FlotoDot' }).exists()).toBe(false)
  })

  it('emits edit when the edit button is clicked', async () => {
    const wrapper = mountHeader()
    await wrapper.findComponent({ name: 'MButton' }).trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })

  it('hides the edit trigger when disabled', () => {
    const wrapper = mountHeader({ disabled: true })
    expect(wrapper.findComponent({ name: 'MButton' }).exists()).toBe(false)
  })

  it('routes AddRelationAction against the asset module for asset sub-types and cmdb for cmdb', () => {
    const asset = mountHeader({
      moduleName: 'asset_hardware',
      resource: { id: 9 },
      disabled: false,
    })
    const assetRelation = asset.findComponent({ name: 'AddRelationAction' })
    expect(assetRelation.props('moduleName')).toBe('asset')
    expect(assetRelation.props('subModuleName')).toBe('asset_hardware')
    expect(assetRelation.props('resourceId')).toBe(9)

    const cmdb = mountHeader({ moduleName: 'cmdb', resource: { id: 9 } })
    expect(cmdb.findComponent({ name: 'AddRelationAction' }).props('moduleName')).toBe('cmdb')
  })

  it('forwards disabled to AddRelationAction and re-emits relation-added', () => {
    const wrapper = mountHeader({ disabled: true })
    expect(wrapper.findComponent({ name: 'AddRelationAction' }).props('disabled')).toBe(true)
    wrapper.findComponent({ name: 'AddRelationAction' }).vm.$emit('added', { id: 5 })
    expect(wrapper.emitted('relation-added')).toEqual([[{ id: 5 }]])
  })

  it('reports inPanel true when the resource is in the open-panels list', () => {
    mockOpenPanels.value = [{ id: 1, moduleName: 'asset_hardware' }]
    const wrapper = mountHeader(
      { moduleName: 'asset_hardware', resource: { id: 1 } },
      { 'before-title': (props) => h('span', { class: 'flag' }, String(props.inPanel)) }
    )
    expect(wrapper.find('.flag').text()).toBe('true')
    mockOpenPanels.value = []
  })

  it('reports inPanel false when the resource is not open', () => {
    const wrapper = mountHeader(
      { moduleName: 'asset_hardware', resource: { id: 1 } },
      { 'before-title': (props) => h('span', { class: 'flag' }, String(props.inPanel)) }
    )
    expect(wrapper.find('.flag').text()).toBe('false')
  })
})
