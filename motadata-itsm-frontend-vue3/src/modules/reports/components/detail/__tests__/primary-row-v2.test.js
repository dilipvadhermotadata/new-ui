import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/filters/datetime', () => ({ default: (v) => `datetime:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `timeago:${v}` }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import PrimaryRowV2 from '../primary-row-v2.vue'

const REPORT = {
  id: 10,
  name: 'SLA Breach Summary — July',
  moduleName: 'request',
  reportType: 'tabular',
  owner: 7,
  createdAt: 1754000000000,
}

function entriesFor(resource) {
  const wrapper = shallowMount(PrimaryRowV2, { props: { resource } })
  return wrapper.findComponent({ name: 'DetailMetaRow' }).props('entries')
}

function entry(resource, key) {
  return entriesFor(resource).find((e) => e.key === key)
}

describe('ReportPrimaryRowV2', () => {
  it('shows created-by, created-at, module and type, in that order', () => {
    expect(entriesFor(REPORT).map((e) => e.key)).toEqual([
      'owner',
      'createdAt',
      'module',
      'reportType',
    ])
  })

  it('labels the owner entry but leaves its value to the avatar slot', () => {
    const e = entry(REPORT, 'owner')
    expect(e.label).toBe('created_by')
    expect(e.value).toBeUndefined()
  })

  it('trails the absolute created date with a relative one', () => {
    const e = entry(REPORT, 'createdAt')
    expect(e.value).toBe(`datetime:${REPORT.createdAt}`)
    expect(e.suffix).toBe(`(timeago:${REPORT.createdAt})`)
  })

  it('translates the reported-on module by its own key', () => {
    expect(entry(REPORT, 'module').value).toBe('request')
  })

  it('translates remote_deployment under the key the reports list uses for it', () => {
    expect(entry({ ...REPORT, moduleName: 'remote_deployment' }, 'module').value).toBe('deployment')
  })

  it('names the report type', () => {
    expect(entry(REPORT, 'reportType').value).toBe('reportModule.type.tabular')
  })

  it('omits entries the report has no value for', () => {
    const keys = entriesFor({ id: 10, name: 'x' }).map((e) => e.key)
    expect(keys).toEqual([])
  })
})
