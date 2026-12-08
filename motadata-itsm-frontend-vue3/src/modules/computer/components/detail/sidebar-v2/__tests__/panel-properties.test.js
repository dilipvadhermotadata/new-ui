import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    CMDB: 'cmdb',
    PATCH: 'patch',
    VULN: 'vuln',
    ASSET_HARDWARE: 'asset_hardware',
  },
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['asset', 'cmdb', 'patch', 'vuln'] } }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: () => ({ name: 'x', params: { id: 1 } }) }),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ resolve: () => ({ href: '/x/1' }) }) }))

vi.mock('@/state/preference/api', () => ({
  getPreferenceApi: vi.fn().mockResolvedValue({}),
  getTenantPreferenceApi: vi.fn().mockResolvedValue({}),
  updatePreferenceApi: vi.fn().mockResolvedValue({}),
  updateTenantPreferenceApi: vi.fn().mockResolvedValue({}),
}))

import { seedPinnedFields, savedPinnedFields, resetPinSaves } from '@/tests/helpers/preference-pins'
import PanelProperties from '@/modules/computer/components/detail/sidebar-v2/panel-properties.vue'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'

const MODULE = 'patch_computers'

const baseResource = {
  id: 1,
  healthType: 'healthy',
  ipAddress: '10.0.0.4',
  platform: 'windows',
  tags: ['prod'],
  lastPatchScanTime: 100,
  lastRebootTime: 300,
}

// The collapse panels only render their bodies when expanded, and the global
// MCollapse stub does not model that — render every body unconditionally so
// the rows under test reach the DOM.
const MCollapseStub = { name: 'MCollapse', template: '<div><slot /></div>' }
const MCollapsePanelStub = {
  name: 'MCollapsePanel',
  template: '<section class="panel"><slot name="header" /><slot /></section>',
}

function mountPanel(props = {}) {
  return mount(PanelProperties, {
    props: { resource: baseResource, moduleName: MODULE, ...props },
    global: {
      stubs: {
        MCollapse: MCollapseStub,
        MCollapsePanel: MCollapsePanelStub,
        FlotoScrollView: { template: '<div><slot /></div>' },
      },
    },
  })
}

const panels = (wrapper) => wrapper.findAll('section.panel')
const rowLabels = (wrapper, index) =>
  panels(wrapper)
    [index].findAllComponents(PinnableFieldRow)
    .map((r) => r.props('label'))

beforeEach(() => resetPinSaves())

describe('ComputerPanelProperties — cards', () => {
  it('renders the details card and the scan card when nothing is pinned', () => {
    const wrapper = mountPanel()
    expect(panels(wrapper)).toHaveLength(2)
    expect(rowLabels(wrapper, 0)).toContain('ip_address')
    expect(rowLabels(wrapper, 1)).toEqual([
      'patch_scan_date',
      'vulnerability_scan_date',
      'last_reboot_time',
    ])
  })

  it('hides the pinned card entirely while nothing is pinned', () => {
    const cards = panels(mountPanel())
    expect(cards.some((c) => c.text().includes('pinned_fields'))).toBe(false)
  })

  it('moves a pinned field into its own card above the details card', () => {
    seedPinnedFields(MODULE, ['ipAddress'])
    const wrapper = mountPanel()
    expect(panels(wrapper)).toHaveLength(3)
    expect(rowLabels(wrapper, 0)).toEqual(['ip_address'])
    expect(rowLabels(wrapper, 1)).not.toContain('ip_address')
  })

  it('drops the scan card once every scan field is pinned', () => {
    seedPinnedFields(MODULE, ['lastPatchScanTime', 'lastVulnScanTime', 'lastRebootTime'])
    const wrapper = mountPanel()
    expect(panels(wrapper)).toHaveLength(2)
    expect(rowLabels(wrapper, 0)).toEqual([
      'patch_scan_date',
      'vulnerability_scan_date',
      'last_reboot_time',
    ])
  })
})

describe('ComputerPanelProperties — pinning', () => {
  it('persists a pin under this module’s own storage key', async () => {
    const wrapper = mountPanel()
    const row = wrapper
      .findAllComponents(PinnableFieldRow)
      .find((r) => r.props('label') === 'ip_address')
    await row.vm.$emit('toggle-pin')
    await flushPromises()
    expect(savedPinnedFields(MODULE)).toEqual(['ipAddress'])
  })
})

describe('ComputerPanelProperties — search', () => {
  it('filters the rows down to the matching field labels', async () => {
    const wrapper = mountPanel()
    await wrapper.findComponent({ name: 'MInput' }).setValue('os_')
    expect(rowLabels(wrapper, 0)).toEqual(['os_name', 'os_version'])
  })
})

describe('ComputerPanelProperties — field edits', () => {
  it('re-emits a field change to the sidebar shell', async () => {
    const wrapper = mountPanel()
    const row = wrapper.findAllComponents(PinnableFieldRow).find((r) => r.props('label') === 'tag')
    row.props('componentProps')['onUpdate:modelValue'](['eu'])
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ tags: ['eu'] }])
  })

  it('passes disabled down into the editable tags picker', () => {
    const wrapper = mountPanel({ disabled: true })
    const row = wrapper.findAllComponents(PinnableFieldRow).find((r) => r.props('label') === 'tag')
    expect(row.props('componentProps').disabled).toBe(true)
  })
})
