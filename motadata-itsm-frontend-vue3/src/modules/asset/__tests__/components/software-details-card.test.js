import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => (val ? `formatted-${val}` : null)),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: (value, currencyId) => `${currencyId || 'none'}:${value}`,
  }),
}))

import SoftwareDetailsCard from '../../components/overview/software-details-card.vue'

const mountCard = (props = {}) =>
  shallowMount(SoftwareDetailsCard, { props: { resource: {}, ...props } })

const state = (wrapper) => wrapper.vm.$.setupState

describe('AssetSoftwareDetailsCard', () => {
  it('reads the cost off the property group, in its own currency', () => {
    const s = state(mountCard({ property: { softwareCost: 120, currencyId: 4 } }))
    expect(s.softwareCost).toBe('4:120')
  })

  it('keeps a zero cost as a value but blanks a missing one', () => {
    expect(state(mountCard({ property: { softwareCost: 0, currencyId: 4 } })).softwareCost).toBe(
      '4:0'
    )
    expect(state(mountCard({ property: {} })).softwareCost).toBe('---')
    expect(state(mountCard({ property: { softwareCost: null } })).softwareCost).toBe('---')
    expect(state(mountCard()).softwareCost).toBe('---')
  })

  it('prefers the recorded audit date over the last discovery', () => {
    const resource = { lastDiscoveredTime: 50 }
    expect(state(mountCard({ resource, property: { lastAuditDate: 900 } })).lastAudit).toBe(
      'formatted-900'
    )
    expect(state(mountCard({ resource, property: {} })).lastAudit).toBe('formatted-50')
    expect(state(mountCard()).lastAudit).toBe('---')
  })

  it('joins the executable file names, or blanks an empty list', () => {
    expect(
      state(mountCard({ property: { executableFileNames: ['a.exe', 'b.exe'] } })).executables
    ).toBe('a.exe, b.exe')
    expect(state(mountCard({ property: { executableFileNames: [] } })).executables).toBe('---')
    expect(state(mountCard()).executables).toBe('---')
  })

  it('dates first detection from createdAt, falling back to createdTime', () => {
    expect(state(mountCard({ resource: { createdAt: 7, createdTime: 9 } })).createdOn).toBe(
      'formatted-7'
    )
    expect(state(mountCard({ resource: { createdTime: 9 } })).createdOn).toBe('formatted-9')
    expect(state(mountCard()).createdOn).toBe('---')
  })

  it('declares the edit event the pencil raises', () => {
    const wrapper = mountCard({ canEdit: true })
    wrapper.vm.$emit('edit')
    expect(wrapper.emitted('edit')).toHaveLength(1)
    expect(wrapper.props('canEdit')).toBe(true)
    expect(mountCard().props('canEdit')).toBe(false)
  })
})

describe('AssetSoftwareDetailsCard category row', () => {
  const mountRendered = (props) =>
    shallowMount(SoftwareDetailsCard, {
      props: { resource: {}, ...props },
      global: { renderStubDefaultSlot: true },
    })

  it('labels the row Software Category, since it reads swCategoryId', () => {
    const wrapper = mountRendered({ resource: { swCategoryId: 12 } })
    expect(wrapper.text()).toContain('software_category')
    const picker = wrapper.findComponent({ name: 'FlotoCategoryPicker' })
    expect(picker.exists()).toBe(true)
    expect(picker.attributes('model-value')).toBe('12')
  })

  it('blanks the row when the asset has no software category', () => {
    const wrapper = mountRendered({ resource: { categoryId: 3 } })
    expect(wrapper.findComponent({ name: 'FlotoCategoryPicker' }).exists()).toBe(false)
  })
})
