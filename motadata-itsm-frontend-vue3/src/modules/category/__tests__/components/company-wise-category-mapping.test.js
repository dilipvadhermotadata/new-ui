/**
 * Test type: Component
 * Covers: company-wise-category-mapping.vue — value bridge to emit('change'),
 * getUpdatedCompanyOptions branches (REQUEST + SERVICE_CATALOG + default),
 * companies fetched on setup, displayLabel fallback.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

const getCompaniesApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({
    items: [
      { id: 1, displayName: 'Company A' },
      { id: 2, displayName: 'Company B' },
      { id: 3, displayName: 'Company C' },
    ],
  })
)

vi.mock('@/modules/organization/company-api', () => ({
  getCompaniesApi: getCompaniesApiMock,
}))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    props: ['modelValue', 'buttonSize', 'showIcon', 'disabled', 'addBtnText', 'maxItems'],
    emits: ['update:modelValue'],
    template: `
      <div class="stub-multi" :data-max-items="maxItems">
        <slot name="add-item" :add="() => $emit('update:modelValue', [...(modelValue || []), {}])" />
        <template v-for="(item, idx) in modelValue" :key="idx">
          <slot
            :item="item"
            :remove="() => {}"
            :update="(val) => $emit('update:modelValue', modelValue.map((v, i) => i === idx ? val : v))"
          />
        </template>
      </div>
    `,
  },
}))

vi.mock('../../components/company-wise-category-item.vue', () => ({
  default: {
    name: 'CompanyWiseCategoryMappingItem',
    props: [
      'item',
      'remove',
      'update',
      'availableKeywords',
      'moduleName',
      'availableCompanyOptions',
    ],
    template: '<div class="stub-item" />',
  },
}))

import CompanyWiseCategoryMapping from '../../components/company-wise-category-mapping.vue'

const formItemStub = {
  name: 'FlotoFormItem',
  props: ['label'],
  template: '<div class="stub-form-item" :data-label="label"><slot /></div>',
}

const mountMapping = async (props = {}) => {
  const wrapper = mount(CompanyWiseCategoryMapping, {
    props: {
      moduleName: 'request',
      value: [],
      ...props,
    },
    global: {
      stubs: { FlotoFormItem: formItemStub },
    },
  })
  await nextTick()
  await new Promise((r) => setTimeout(r, 0))
  return wrapper
}

describe('CompanyWiseCategoryMapping', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getCompaniesApiMock.mockReset().mockResolvedValue({
      items: [
        { id: 1, displayName: 'Company A' },
        { id: 2, displayName: 'Company B' },
        { id: 3, displayName: 'Company C' },
      ],
    })
  })

  describe('initialization', () => {
    it('fetches companies on setup with archived:true', async () => {
      await mountMapping()
      expect(getCompaniesApiMock).toHaveBeenCalledWith(
        {},
        undefined,
        undefined,
        { archived: true }
      )
    })

    it('renders MultipleFormItems wrapper inside FlotoFormItem', async () => {
      const wrapper = await mountMapping()
      expect(wrapper.findComponent({ name: 'MultipleFormItems' }).exists()).toBe(true)
    })
  })

  describe('displayLabel', () => {
    it('uses provided label prop', async () => {
      const wrapper = await mountMapping({ label: 'Add custom prefix' })
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.props('label')).toBe('Add custom prefix')
    })

    it('falls back to translated "add_prefix" when no label given', async () => {
      const wrapper = await mountMapping()
      const formItem = wrapper.findComponent({ name: 'FlotoFormItem' })
      expect(formItem.props('label')).toBe('add_prefix')
    })
  })

  describe('value bridge', () => {
    it('treats null value as empty array', async () => {
      const wrapper = await mountMapping({ value: null })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      expect(multi.props('modelValue')).toEqual([])
    })

    it('passes through populated value', async () => {
      const value = [{ companyId: 1, prefixValue: 'A' }]
      const wrapper = await mountMapping({ value })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      expect(multi.props('modelValue')).toEqual(value)
    })

    it('emits change with the new array when MultipleFormItems updates', async () => {
      const wrapper = await mountMapping({ value: [] })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      await multi.vm.$emit('update:modelValue', [{ companyId: 1 }])
      expect(wrapper.emitted('change')).toEqual([[[{ companyId: 1 }]]])
    })

    it('emits change with empty array when value becomes null', async () => {
      const wrapper = await mountMapping({ value: [{}] })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      await multi.vm.$emit('update:modelValue', null)
      expect(wrapper.emitted('change')).toEqual([[[]]])
    })
  })

  describe('maxItems', () => {
    it('uses allowedCompanyIds.length when allowedCompanyIds is non-empty', async () => {
      const wrapper = await mountMapping({
        moduleName: 'service_catalog',
        allowedCompanyIds: [10, 20],
      })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      expect(multi.props('maxItems')).toBe(2)
    })

    it('uses companyOptions.length when allowedCompanyIds is empty', async () => {
      const wrapper = await mountMapping({
        moduleName: 'request',
        allowedCompanyIds: [],
      })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      expect(multi.props('maxItems')).toBe(3)
    })
  })

  describe('getUpdatedCompanyOptions', () => {
    it('disables already-picked companies for REQUEST module', async () => {
      const wrapper = await mountMapping({
        moduleName: 'request',
        value: [{ companyId: 2 }],
      })
      // Force re-render by triggering an update via MultipleFormItems
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      await multi.vm.$emit('update:modelValue', [{ companyId: 2 }, {}])
      await wrapper.setProps({ value: [{ companyId: 2 }, {}] })
      await nextTick()

      // Inspect via the rendered child: the second item (newly added) should
      // receive disabled options including key=2 disabled
      const items = wrapper.findAllComponents({ name: 'CompanyWiseCategoryMappingItem' })
      expect(items.length).toBeGreaterThan(0)
      const opts = items[items.length - 1].props('availableCompanyOptions')
      const company2 = opts.find((o) => o.key === 2)
      expect(company2.disabled).toBe(true)
    })

    it('filters companyOptions to allowedCompanyIds for SERVICE_CATALOG module', async () => {
      const wrapper = await mountMapping({
        moduleName: 'service_catalog',
        allowedCompanyIds: [1, 3],
        value: [{}],
      })
      const items = wrapper.findAllComponents({ name: 'CompanyWiseCategoryMappingItem' })
      const opts = items[items.length - 1].props('availableCompanyOptions')
      const keys = opts.map((o) => o.key)
      expect(keys).toEqual([1, 3])
    })

    it('returns full unfiltered companyOptions for unrelated module', async () => {
      const wrapper = await mountMapping({
        moduleName: 'change',
        value: [{}],
      })
      const items = wrapper.findAllComponents({ name: 'CompanyWiseCategoryMappingItem' })
      const opts = items[items.length - 1].props('availableCompanyOptions')
      expect(opts.length).toBe(3)
      expect(opts.map((o) => o.key)).toEqual([1, 2, 3])
    })
  })
})
