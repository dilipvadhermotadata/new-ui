/**
 * Test type: Component
 * Covers: components/detail/sidebar-v2/panel-properties.vue — cards, pinning, search, tag edits, layout order
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ago(${v})` }))

vi.mock('@/state/preference/api', () => ({
  getPreferenceApi: vi.fn().mockResolvedValue({}),
  getTenantPreferenceApi: vi.fn().mockResolvedValue({}),
  updatePreferenceApi: vi.fn().mockResolvedValue({}),
  updateTenantPreferenceApi: vi.fn().mockResolvedValue({}),
}))

import { seedPinnedFields, savedPinnedFields, resetPinSaves } from '@/tests/helpers/preference-pins'
import { updatePreferenceApi } from '@/state/preference/api'
import constants from '@/constants'
import PanelProperties from '@/modules/patch/components/detail/sidebar-v2/panel-properties.vue'
import PanelLayoutFooter from '@/components/sidebar-v2/panel-layout-footer.vue'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'

const MODULE = constants.PATCH

const baseResource = {
  id: 7,
  category: 'security',
  severity: 'critical',
  platform: 'windows',
  kbId: 'KB123',
  tags: ['prod'],
  createdAt: 100,
  updatedAt: 200,
}

// The global MCollapse stub does not model open panels; render every body.
const MCollapsePanelStub = {
  name: 'MCollapsePanel',
  template: '<section class="panel"><slot name="header" /><slot /></section>',
}

function mountPanel(props = {}) {
  return mount(PanelProperties, {
    props: { resource: baseResource, ...props },
    global: {
      stubs: {
        MCollapse: { name: 'MCollapse', template: '<div><slot /></div>' },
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
const rowFor = (wrapper, label) =>
  wrapper.findAllComponents(PinnableFieldRow).find((r) => r.props('label') === label)

beforeEach(() => resetPinSaves())

describe('PatchPanelProperties — cards', () => {
  it('renders Key Information then System Information when nothing is pinned', () => {
    const wrapper = mountPanel()
    expect(panels(wrapper)).toHaveLength(2)
    expect(rowLabels(wrapper, 0)).toContain('patch_category')
    expect(rowLabels(wrapper, 0)).not.toContain('created_date')
    expect(rowLabels(wrapper, 1)).toEqual([
      'created_date',
      'last_updated_date',
      'created_by',
      'last_updated_by',
    ])
  })

  it('hides the patch type row until the resource has one', () => {
    expect(rowFor(mountPanel(), 'patch_type')).toBeUndefined()
    const wrapper = mountPanel({ resource: { ...baseResource, patchType: 'security_update' } })
    expect(rowFor(wrapper, 'patch_type')).toBeTruthy()
  })

  it('moves a pinned field into its own card above the others', () => {
    seedPinnedFields(MODULE, ['kbId'])
    const wrapper = mountPanel()
    expect(panels(wrapper)).toHaveLength(3)
    expect(rowLabels(wrapper, 0)).toEqual(['kb_number'])
    expect(rowLabels(wrapper, 1)).not.toContain('kb_number')
  })
})

describe('PatchPanelProperties — pinning', () => {
  it('persists a pin under the patch module storage key', async () => {
    const wrapper = mountPanel()
    await rowFor(wrapper, 'kb_number').vm.$emit('toggle-pin')
    expect(savedPinnedFields(MODULE)).toEqual(['kbId'])
  })

  it('unpins from the Pinned card', async () => {
    seedPinnedFields(MODULE, ['kbId'])
    const wrapper = mountPanel()
    await panels(wrapper)[0].findComponent(PinnableFieldRow).vm.$emit('toggle-pin')
    expect(savedPinnedFields(MODULE)).toEqual([])
  })
})

describe('PatchPanelProperties — search', () => {
  it('filters rows by label and drops a card left empty', async () => {
    const wrapper = mountPanel()
    await wrapper.findComponent({ name: 'MInput' }).setValue('created')
    expect(panels(wrapper)).toHaveLength(1)
    expect(rowLabels(wrapper, 0)).toEqual(['created_date', 'created_by'])
  })
})

describe('PatchPanelProperties — edits and layout', () => {
  it('re-emits a tag change to the sidebar shell', () => {
    const wrapper = mountPanel()
    rowFor(wrapper, 'tags').props('componentProps')['onUpdate:modelValue'](['eu'])
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ tags: ['eu'] }])
  })

  it('passes disabled down into the tags picker', () => {
    const wrapper = mountPanel({ disabled: true })
    expect(rowFor(wrapper, 'tags').props('componentProps').disabled).toBe(true)
  })

  it('lays the cards out in the order saved from the layout footer', async () => {
    const wrapper = mountPanel()
    const titles = () => panels(wrapper).map((p) => p.find('.sidebar-v2-panel-card-title').text())
    expect(titles()).toEqual(['key_information', 'system_information'])
    wrapper.findComponent(PanelLayoutFooter).vm.$emit('save', [
      { key: 'system', label: 'system_information' },
      { key: 'key', label: 'key_information' },
    ])
    await flushPromises()
    expect(updatePreferenceApi.mock.calls.at(-1)[0].modulePreferences[MODULE].sections).toEqual([
      { view: 'system_information', order: 1 },
      { view: 'key_information', order: 2 },
    ])
    expect(titles()).toEqual(['system_information', 'key_information'])
    expect(wrapper.findComponent(PanelLayoutFooter).props('visibleCount')).toBe(2)
  })
})
