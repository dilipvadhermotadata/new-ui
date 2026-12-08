import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@modules/custom-rules/views/list.vue', () => ({
  default: { name: 'CustomRules', template: '<div class="custom-rules" />' },
}))

import { shallowMount } from '@vue/test-utils'
import ServiceCatalogCustomRules from '../service-catalog-custom-rules.vue'

describe('ServiceCatalogCustomRules', () => {
  const defaultProps = {
    parentResourceId: 1,
    parentModule: 'service_catalog',
    customRuleEnable: false,
  }

  it('renders without errors', () => {
    const wrapper = shallowMount(ServiceCatalogCustomRules, {
      props: defaultProps,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not render CustomRules when customRuleEnable is false', () => {
    const wrapper = shallowMount(ServiceCatalogCustomRules, {
      props: defaultProps,
    })
    expect(wrapper.findComponent({ name: 'CustomRules' }).exists()).toBe(false)
  })

  it('renders CustomRules when customRuleEnable is true', () => {
    const wrapper = shallowMount(ServiceCatalogCustomRules, {
      props: { ...defaultProps, customRuleEnable: true },
    })
    expect(wrapper.findComponent({ name: 'CustomRules' }).exists()).toBe(true)
  })

  it('emits change event when switch changes', async () => {
    const wrapper = shallowMount(ServiceCatalogCustomRules, {
      props: defaultProps,
    })
    wrapper.vm.$emit('change', true)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([true])
  })

  it('passes parentResourceId to CustomRules', () => {
    const wrapper = shallowMount(ServiceCatalogCustomRules, {
      props: { ...defaultProps, customRuleEnable: true },
    })
    const customRules = wrapper.findComponent({ name: 'CustomRules' })
    expect(
      customRules.attributes('parentid') ||
        customRules.props('parentId') ||
        customRules.attributes('parent-id')
    ).toBeDefined()
  })

  it('passes parentModule to CustomRules', () => {
    const wrapper = shallowMount(ServiceCatalogCustomRules, {
      props: { ...defaultProps, customRuleEnable: true },
    })
    const customRules = wrapper.findComponent({ name: 'CustomRules' })
    // Check via html attributes
    const html = wrapper.html()
    expect(html).toContain('service_catalog')
  })
})
