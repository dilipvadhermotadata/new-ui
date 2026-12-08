import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'

const { searchInstallationsApi } = vi.hoisted(() => ({ searchInstallationsApi: vi.fn() }))
vi.mock('../../os-deployment-api', () => ({
  searchInstallationsApi: (...a) => searchInstallationsApi(...a),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light' } }),
}))
vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: (color) => ({ color }),
  colors: { primary: '#0070f3', error: '#e00' },
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))

import InstallationStatusTab from '../installation-status-tab.vue'

const baseProps = (over = {}) => ({ resourceId: 7, ...over })

describe('components/installation-status-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required props', () => {
    const w = shallowMountWithPlugins(InstallationStatusTab, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('fetchInstallations calls API with resourceId, limit, offset', () => {
    searchInstallationsApi.mockResolvedValueOnce({ items: [], total: 0 })
    const w = shallowMountWithPlugins(InstallationStatusTab, { props: baseProps() })
    w.vm.$.setupState.fetchInstallations(10, 0)
    expect(searchInstallationsApi).toHaveBeenCalledWith(7, null, 10, 0)
  })

  it('getStatusLabel maps known statuses', () => {
    const w = shallowMountWithPlugins(InstallationStatusTab, { props: baseProps() })
    expect(typeof w.vm.$.setupState.getStatusLabel('IN_PROGRESS')).toBe('string')
    expect(typeof w.vm.$.setupState.getStatusLabel('FAILED')).toBe('string')
  })

  it('getStatusLabel falls back to value or ---', () => {
    const w = shallowMountWithPlugins(InstallationStatusTab, { props: baseProps() })
    expect(w.vm.$.setupState.getStatusLabel('UNKNOWN')).toBe('UNKNOWN')
    expect(w.vm.$.setupState.getStatusLabel(undefined)).toBe('---')
  })

  it('getStatusStyle returns object for each known status', () => {
    const w = shallowMountWithPlugins(InstallationStatusTab, { props: baseProps() })
    expect(w.vm.$.setupState.getStatusStyle('IN_PROGRESS')).toEqual({ color: '#0070f3' })
    expect(w.vm.$.setupState.getStatusStyle('FAILED')).toEqual({ color: '#e00' })
  })

  it('getStatusStyle defaults to primary for unknown', () => {
    const w = shallowMountWithPlugins(InstallationStatusTab, { props: baseProps() })
    expect(w.vm.$.setupState.getStatusStyle('OTHER')).toEqual({ color: '#0070f3' })
  })

  it('tableColumns has 4 entries', () => {
    const w = shallowMountWithPlugins(InstallationStatusTab, { props: baseProps() })
    expect(w.vm.$.setupState.tableColumns.length).toBe(4)
    expect(w.vm.$.setupState.tableColumns.map((c) => c.key)).toEqual([
      'macAddress',
      'installationStatus',
      'deploymentStartTime',
      'remarks',
    ])
  })
})

/** The column cells, which the global crud stub never renders. */
describe('components/installation-status-tab.vue cells', () => {
  let cellItem

  const crudStub = {
    name: 'FlotoCrudContainer',
    props: ['columns', 'fetchFn'],
    template: `
      <div class="crud">
        <slot name="macAddress" :item="item" />
        <slot name="installationStatus" :item="item" />
        <slot name="deploymentStartTime" :item="item" />
        <slot name="remarks" :item="item" />
      </div>
    `,
    setup: () => ({ item: cellItem }),
  }

  const stubs = {
    FlotoCrudContainer: crudStub,
    MTag: {
      name: 'MTag',
      props: { closable: { type: Boolean, default: true } },
      template: '<span class="tag" v-bind="$attrs"><slot /></span>',
    },
  }

  const mountCells = (item = {}) => {
    cellItem = {
      macAddress: '00:1B:44:11:3A:B7',
      installationStatus: 'IN_PROGRESS',
      deploymentStartTime: 1700000000000,
      remarks: 'Copying image',
      ...item,
    }
    return shallowMountWithPlugins(InstallationStatusTab, {
      props: baseProps(),
      global: { stubs },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    searchInstallationsApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('shows the MAC address', () => {
    expect(mountCells().find('.crud').text()).toContain('00:1B:44:11:3A:B7')
  })

  it('tags an in-progress installation in the primary colour', () => {
    const w = mountCells({ installationStatus: 'IN_PROGRESS' })
    const tag = w.findComponent({ name: 'MTag' })
    expect(tag.text()).toBe('in_progress')
    expect(tag.attributes('style')).toContain('rgb(0, 112, 243)')
    expect(tag.props('closable')).toBe(false)
  })

  it('tags a failed installation in the error colour', () => {
    const w = mountCells({ installationStatus: 'FAILED' })
    const tag = w.findComponent({ name: 'MTag' })
    expect(tag.text()).toBe('failed')
    expect(tag.attributes('style')).toContain('rgb(238, 0, 0)')
  })

  it('shows an unmapped status verbatim, still styled', () => {
    const w = mountCells({ installationStatus: 'QUEUED' })
    expect(w.findComponent({ name: 'MTag' }).text()).toBe('QUEUED')
  })

  it('formats the start time, falling back to a dash', () => {
    expect(mountCells().find('.crud').text()).toContain('dt(1700000000000)')
    const none = mountCells({ deploymentStartTime: null })
    expect(none.findAll('td').map((td) => td.text())).toContain('---')
  })

  it('shows remarks, falling back to a dash', () => {
    expect(mountCells().find('.crud').text()).toContain('Copying image')
    const none = mountCells({ remarks: '' })
    expect(none.find('.crud').text()).toContain('---')
  })

  it('colours the remark red only for a failed installation', () => {
    const failed = mountCells({ installationStatus: 'FAILED', remarks: 'Disk full' })
    expect(failed.find('span.text-error').exists()).toBe(true)

    const ok = mountCells({ installationStatus: 'IN_PROGRESS', remarks: 'Copying' })
    expect(ok.find('span.text-error').exists()).toBe(false)
  })
})
