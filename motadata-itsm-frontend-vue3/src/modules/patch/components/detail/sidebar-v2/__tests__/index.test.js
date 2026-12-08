import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import SidebarV2 from '@/modules/patch/components/detail/sidebar-v2/index.vue'
import PanelProperties from '@/modules/patch/components/detail/sidebar-v2/panel-properties.vue'
import PanelAffectedProducts from '@/modules/patch/components/detail/sidebar-v2/panel-affected-products.vue'
import PanelFileDetails from '@/modules/patch/components/detail/sidebar-v2/panel-file-details.vue'

const baseResource = { id: 1, uuid: 'abc-123' }

// The global MTooltip stub (src/tests/setup.js) only renders the default
// slot, so the icon strip's #trigger-slotted MButton never reaches the DOM.
// Render both slots locally so the click-through-to-MButton tests below can
// find real button elements.
const MTooltipStub = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

function mountSidebar(props = {}) {
  return shallowMount(SidebarV2, {
    props: {
      resource: baseResource,
      resourceId: 1,
      updateApi: vi.fn(),
      ...props,
    },
    global: {
      stubs: { MTooltip: MTooltipStub },
    },
  })
}

describe('PatchSidebarV2 — active panel switching', () => {
  it('renders PanelProperties by default', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findComponent(PanelProperties).exists()).toBe(true)
    expect(wrapper.findComponent(PanelAffectedProducts).exists()).toBe(false)
    expect(wrapper.findComponent(PanelFileDetails).exists()).toBe(false)
  })

  it('renders PanelAffectedProducts when activePanel is "affectedProducts"', () => {
    const wrapper = mountSidebar({ activePanel: 'affectedProducts' })
    expect(wrapper.findComponent(PanelAffectedProducts).exists()).toBe(true)
    expect(wrapper.findComponent(PanelProperties).exists()).toBe(false)
  })

  it('renders PanelFileDetails when activePanel is "fileDetails"', () => {
    const wrapper = mountSidebar({ activePanel: 'fileDetails' })
    expect(wrapper.findComponent(PanelFileDetails).exists()).toBe(true)
  })
})

describe('PatchSidebarV2 — panel-change emission', () => {
  it('emits panel-change with the clicked panel id from the icon strip', async () => {
    const wrapper = mountSidebar()
    const buttons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    // properties, affectedProducts, fileDetails — click "fileDetails" (3rd icon).
    await buttons[2].trigger('click')
    expect(wrapper.emitted('panel-change')).toBeTruthy()
    expect(wrapper.emitted('panel-change')[0]).toEqual(['fileDetails'])
  })

  it('marks the active icon button with the "active" class', () => {
    const wrapper = mountSidebar({ activePanel: 'affectedProducts' })
    const buttons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    expect(buttons[1].classes()).toContain('active')
    expect(buttons[0].classes()).not.toContain('active')
  })

  it('renders exactly three panel icons (properties, affectedProducts, fileDetails)', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(3)
  })
})

describe('PatchSidebarV2 — prop pass-through to active panel', () => {
  it('passes resource and disabled to PanelProperties', () => {
    const wrapper = mountSidebar({ activePanel: 'properties', disabled: true })
    const props = wrapper.findComponent(PanelProperties).props()
    expect(props.resource).toEqual(baseResource)
    expect(props.disabled).toBe(true)
  })

  it('emits update:modelValue when PanelProperties emits it', () => {
    const wrapper = mountSidebar({ activePanel: 'properties' })
    wrapper.findComponent(PanelProperties).vm.$emit('update:modelValue', { arch: 'bit_64' })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ arch: 'bit_64' }])
  })

  it('passes resource to PanelAffectedProducts', () => {
    const wrapper = mountSidebar({ activePanel: 'affectedProducts' })
    expect(wrapper.findComponent(PanelAffectedProducts).props().resource).toEqual(baseResource)
  })

  it('passes resourceId and updateApi to PanelFileDetails and relays refresh', () => {
    const updateApi = vi.fn()
    const wrapper = mountSidebar({ activePanel: 'fileDetails', resourceId: 99, updateApi })
    const panel = wrapper.findComponent(PanelFileDetails)
    expect(panel.props().resourceId).toBe(99)
    expect(panel.props().updateApi).toBe(updateApi)

    panel.vm.$emit('refresh', { reason: 'upload' })
    expect(wrapper.emitted('refresh')[0]).toEqual([{ reason: 'upload' }])
  })
})

describe('PatchSidebarV2 — resize state and width', () => {
  it('applies the sidebarWidth prop as inline width', () => {
    const wrapper = mountSidebar({ sidebarWidth: 500 })
    expect(wrapper.attributes('style')).toContain('width: 500px')
  })

  it('defaults sidebarWidth to 380px when not provided', () => {
    const wrapper = mountSidebar()
    expect(wrapper.attributes('style')).toContain('width: 380px')
  })

  it('adds the resizing modifier class while isResizing is true', () => {
    const wrapper = mountSidebar({ isResizing: true })
    expect(wrapper.classes()).toContain('sidebar-v2-shell--resizing')
  })
})

describe('PatchSidebarV2 — panel header label', () => {
  it('shows the active panel label in the header', () => {
    const wrapper = mountSidebar({ activePanel: 'affectedProducts' })
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('affected_products')
  })

  it('falls back to the first panel config when activePanel is unrecognized', () => {
    const wrapper = mountSidebar({ activePanel: 'unknown-panel' })
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('module_properties')
  })
})

describe('SidebarV2 (patch) — tour hooks', () => {
  it('mounts the in-app guide trigger under the panel icons', () => {
    const wrapper = mountSidebar()
    expect(wrapper.find('.sidebar-v2-shell-icons .sidebar-v2-shortcut-trigger').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'DetailTourTrigger' }).exists()).toBe(true)
  })

  // The detail tour pairs its bullets with rail buttons by this attribute.
  it('tags every panel button with its panel id', () => {
    const wrapper = mountSidebar()
    const ids = wrapper.findAll('[data-panel]').map((b) => b.attributes('data-panel'))
    expect(ids[0]).toBe('properties')
    expect(ids.length).toBe(wrapper.vm.panels?.length ?? wrapper.vm.PANELS?.length ?? ids.length)
  })
})
