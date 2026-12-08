import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ago(${v})` }))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))
vi.mock('@/state/deployment-policy/deploymentPolicyStore', () => ({
  useDeploymentPolicyStore: () => ({ options: [] }),
}))

vi.mock('@/state/preference/api', () => ({
  getPreferenceApi: vi.fn().mockResolvedValue({}),
  getTenantPreferenceApi: vi.fn().mockResolvedValue({}),
  updatePreferenceApi: vi.fn().mockResolvedValue({}),
  updateTenantPreferenceApi: vi.fn().mockResolvedValue({}),
}))

import { seedPinnedFields, savedPinnedFields, resetPinSaves } from '@/tests/helpers/preference-pins'
import PanelProperties from '@/modules/remote-deployment/components/detail/sidebar-v2/panel-properties.vue'
import PinnableFieldRow from '@/components/detail-field-row/pinnable-field-row.vue'

const MODULE = 'patch_remote_deployment'

const baseResource = {
  id: 1,
  remoteDeployStage: 'draft',
  origin: 'patch_test_task',
  action: 'install',
  notifiedTechnicians: [4],
  enableRetryForFail: true,
  retryCount: 3,
}

// The collapse panels only render their bodies when expanded, and the global
// MCollapse stub does not model that — render both bodies unconditionally so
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

const rowLabels = (wrapper, panelIndex) =>
  wrapper
    .findAll('section.panel')
    [panelIndex].findAllComponents(PinnableFieldRow)
    .map((r) => r.props('label'))

beforeEach(() => resetPinSaves())

describe('RemoteDeploymentPanelProperties — sections', () => {
  // Key Information first, System Information second — the same split patch
  // uses; the four audit fields are the only ones in the system card.
  it('splits the fields across the Key and System cards', () => {
    const wrapper = mountPanel()
    expect(wrapper.findAll('section.panel')).toHaveLength(2)

    const keyLabels = rowLabels(wrapper, 0)
    expect(keyLabels).toContain('notify_to')
    expect(keyLabels).toContain('retry_count')
    expect(keyLabels).not.toContain('last_updated_by')

    expect(rowLabels(wrapper, 1)).toEqual([
      'created_date',
      'last_updated_date',
      'created_by',
      'last_updated_by',
    ])
  })

  it('hides the pinned card entirely while nothing is pinned', () => {
    expect(mountPanel().findAll('section.panel')).toHaveLength(2)
  })

  it('splits a pinned field into its own card, out of its section', () => {
    seedPinnedFields(MODULE, ['retryCount'])
    const wrapper = mountPanel()
    expect(wrapper.findAll('section.panel')).toHaveLength(3)
    expect(rowLabels(wrapper, 0)).toEqual(['retry_count'])
    expect(rowLabels(wrapper, 1)).not.toContain('retry_count')
  })

  // A search that matches nothing in System Information drops that card rather
  // than rendering it empty.
  it('drops a section with nothing left to show', async () => {
    const wrapper = mountPanel()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'retry')
    expect(wrapper.findAll('section.panel')).toHaveLength(1)
  })
})

describe('RemoteDeploymentPanelProperties — pinning', () => {
  it('persists a pin under this module’s own storage key', async () => {
    const wrapper = mountPanel()
    const row = wrapper
      .findAllComponents(PinnableFieldRow)
      .find((r) => r.props('label') === 'retry_count')
    await row.vm.$emit('toggle-pin')
    expect(savedPinnedFields(MODULE)).toEqual(['retryCount'])
    expect(rowLabels(wrapper, 0)).toEqual(['retry_count'])
  })

  it('unpins from the pinned card and returns the field to the details card', async () => {
    seedPinnedFields(MODULE, ['retryCount'])
    const wrapper = mountPanel()
    await wrapper.findAllComponents(PinnableFieldRow)[0].vm.$emit('toggle-pin')
    expect(savedPinnedFields(MODULE)).toEqual([])
    expect(rowLabels(wrapper, 0)).toContain('retry_count')
  })
})

describe('RemoteDeploymentPanelProperties — search', () => {
  it('filters the rows by label', async () => {
    const wrapper = mountPanel()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'retry')
    expect(rowLabels(wrapper, 0)).toEqual(['retry_failed_configuration', 'retry_count'])
  })

  it('is case-insensitive', async () => {
    const wrapper = mountPanel()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'RETRY_COUNT')
    expect(rowLabels(wrapper, 0)).toEqual(['retry_count'])
  })
})

describe('RemoteDeploymentPanelProperties — field edits', () => {
  it('bubbles a field change up to the sidebar shell', () => {
    const wrapper = mountPanel()
    const notify = wrapper
      .findAllComponents(PinnableFieldRow)
      .find((r) => r.props('label') === 'notify_to')
    notify.props('componentProps')['onUpdate:modelValue']([7])
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ notifiedTechnicians: [7] }])
  })

  it('freezes the technician picker when the whole page is disabled', () => {
    const wrapper = mountPanel({ disabled: true })
    const notify = wrapper
      .findAllComponents(PinnableFieldRow)
      .find((r) => r.props('label') === 'notify_to')
    expect(notify.props('componentProps').disabled).toBe(true)
  })
})
