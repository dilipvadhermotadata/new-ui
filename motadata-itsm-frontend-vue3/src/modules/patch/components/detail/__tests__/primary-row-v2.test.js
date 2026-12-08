import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import PrimaryRowV2 from '@/modules/patch/components/detail/primary-row-v2.vue'

function mountRow(resource = {}) {
  return shallowMount(PrimaryRowV2, {
    props: { resource },
  })
}

function entries(wrapper) {
  return wrapper.findComponent({ name: 'DetailMetaRow' }).props('entries')
}

describe('PatchPrimaryRowV2', () => {
  it('renders category, severity and approval status entries with their labels', () => {
    const list = entries(
      mountRow({ category: 'hotfix', severity: 'critical', approvalStatus: 'approved' })
    )
    expect(list.find((e) => e.key === 'category').value).toBe('Hotfix')
    expect(list.find((e) => e.key === 'severity').value).toBe('Critical')
    expect(list.find((e) => e.key === 'approvalStatus').value).toBe('Approved')
  })

  it('omits category/severity/approvalStatus entries when absent from the resource', () => {
    const list = entries(mountRow({}))
    expect(list.some((e) => ['category', 'severity', 'approvalStatus'].includes(e.key))).toBe(false)
  })

  it('formats the release date when present', () => {
    const list = entries(mountRow({ releaseDate: new Date('2024-06-09T00:00:00').getTime() }))
    expect(list.find((e) => e.key === 'releaseDate').value).toMatch(/Jun 09, 2024/)
  })

  it('shows --- for release date when missing', () => {
    const list = entries(mountRow({}))
    expect(list.find((e) => e.key === 'releaseDate').value).toBe('---')
  })

  it('shows the KB number entry for windows platform', () => {
    const list = entries(mountRow({ platform: 'windows', kbId: 'KB123456' }))
    expect(list.find((e) => e.key === 'kbNumber').value).toBe('KB123456')
  })

  it('shows --- for KB number on windows platform when kbId is missing', () => {
    const list = entries(mountRow({ platform: 'windows' }))
    expect(list.find((e) => e.key === 'kbNumber').value).toBe('---')
  })

  it('hides the KB number entry entirely for non-windows platforms', () => {
    const list = entries(mountRow({ platform: 'linux', kbId: 'KB123456' }))
    expect(list.some((e) => e.key === 'kbNumber')).toBe(false)
  })

  it('falls back to the raw value when category/severity/approvalStatus do not match a known option', () => {
    const list = entries(
      mountRow({
        category: 'unknown_cat',
        severity: 'unknown_sev',
        approvalStatus: 'unknown_status',
      })
    )
    expect(list.find((e) => e.key === 'category').value).toBe('unknown_cat')
    expect(list.find((e) => e.key === 'severity').value).toBe('unknown_sev')
    expect(list.find((e) => e.key === 'approvalStatus').value).toBe('unknown_status')
  })

  it('passes all computed entries through to DetailMetaRow', () => {
    const list = entries(
      mountRow({ category: 'hotfix', severity: 'low', approvalStatus: 'declined' })
    )
    expect(list.length).toBeGreaterThanOrEqual(4)
  })
})
