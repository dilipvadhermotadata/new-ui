/**
 * Test type: Component (presentation)
 * Covers: admin/components/admin-page-header.vue
 *   - renders title in the heading
 *   - renders description when provided, omits it when absent
 *   - renders guide-link <a> with correct attributes when guideLink is given
 *   - uses guideLinkText when provided; falls back to t('doc')
 *   - no <a> rendered when guideLink is omitted
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

import AdminPageHeader from '../admin-page-header.vue'

const mountHeader = (props = {}) =>
  shallowMount(AdminPageHeader, {
    props: { title: 'Test Title', ...props },
    global: {
      stubs: { MIcon: { name: 'MIcon', template: '<span class="stub-icon" />' } },
    },
  })

describe('admin/components/admin-page-header.vue', () => {
  it('renders without error', () => {
    expect(mountHeader().exists()).toBe(true)
  })

  it('renders the title text', () => {
    const wrapper = mountHeader({ title: 'My Admin Page' })
    expect(wrapper.find('.admin-page-header__title').text()).toBe('My Admin Page')
  })

  it('renders description when provided', () => {
    const wrapper = mountHeader({ description: 'Some description' })
    const desc = wrapper.find('.admin-page-header__desc')
    expect(desc.exists()).toBe(true)
    expect(desc.text()).toBe('Some description')
  })

  it('does not render description element when description is absent', () => {
    const wrapper = mountHeader()
    expect(wrapper.find('.admin-page-header__desc').exists()).toBe(false)
  })

  it('renders guide link anchor when guideLink is provided', () => {
    const wrapper = mountHeader({ guideLink: 'https://example.com/guide' })
    const link = wrapper.find('.admin-page-header__guide-link')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe('https://example.com/guide')
  })

  it('sets target="_blank" and rel="noopener noreferrer" on the guide link', () => {
    const wrapper = mountHeader({ guideLink: 'https://example.com/guide' })
    const link = wrapper.find('.admin-page-header__guide-link')
    expect(link.attributes('target')).toBe('_blank')
    expect(link.attributes('rel')).toBe('noopener noreferrer')
  })

  it('uses guideLinkText when provided', () => {
    const wrapper = mountHeader({
      guideLink: 'https://example.com',
      guideLinkText: 'Custom Guide Text',
    })
    expect(wrapper.find('.admin-page-header__guide-link').text()).toContain('Custom Guide Text')
  })

  it('falls back to t("doc") when guideLinkText is not provided', () => {
    const wrapper = mountHeader({ guideLink: 'https://example.com' })
    // t() in mock simply returns the key
    expect(wrapper.find('.admin-page-header__guide-link').text()).toContain('doc')
  })

  it('does not render guide link when guideLink is absent', () => {
    const wrapper = mountHeader()
    expect(wrapper.find('.admin-page-header__guide-link').exists()).toBe(false)
  })

  it('does not render the meta section when both description and guideLink are absent', () => {
    const wrapper = mountHeader()
    expect(wrapper.find('.admin-page-header__meta').exists()).toBe(false)
  })

  it('renders the meta section when only description is given', () => {
    const wrapper = mountHeader({ description: 'desc only' })
    expect(wrapper.find('.admin-page-header__meta').exists()).toBe(true)
  })

  it('renders the meta section when only guideLink is given', () => {
    const wrapper = mountHeader({ guideLink: 'https://example.com' })
    expect(wrapper.find('.admin-page-header__meta').exists()).toBe(true)
  })
})
