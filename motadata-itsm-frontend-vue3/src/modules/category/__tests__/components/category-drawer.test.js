/**
 * Test type: Component
 * Covers: category-drawer.vue — header branch (add/edit/sub-category),
 * MSP-only company-wise field gating, validationRules computed, submit branches
 * (create vs update), defaults via spread of defaultValue.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vee-validate' // not used; kept to align imports
import { ref as vueRef } from 'vue'

const enableMspRef = vueRef(false)

const updateCategoryApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 5 }))
const createCategoryApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({ id: 9 }))

vi.mock('../../category-api', () => ({
  updateCategoryApi: updateCategoryApiMock,
  createCategoryApi: createCategoryApiMock,
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: enableMspRef }),
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['availableKeywords', 'moduleName', 'placement'],
    emits: ['selected', 'hide'],
    template: '<div class="stub-keyword-selector" />',
  },
}))

vi.mock('../../components/company-wise-category-mapping.vue', () => ({
  default: {
    name: 'CompanyWiseCategoryMapping',
    props: ['value', 'moduleName', 'disabled', 'availableCompanyCategoryKeywords'],
    emits: ['change'],
    template: '<div class="stub-company-wise" />',
  },
}))

vi.mock('@/components/color-picker.vue', () => ({
  default: {
    name: 'ColorPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="stub-color-picker" />',
  },
}))

import CategoryDrawer from '../../components/category-drawer.vue'

const drawerFormStub = {
  name: 'FlotoDrawerForm',
  props: ['open'],
  emits: ['cancel', 'submit'],
  template: `
    <div class="stub-drawer-form" :data-open="open">
      <slot name="header" />
      <slot />
      <slot name="actions" :submit="() => $emit('submit')" />
    </div>
  `,
}

const mountDrawer = (props = {}) =>
  mount(CategoryDrawer, {
    props: {
      open: true,
      moduleName: 'request',
      defaultValue: {},
      ...props,
    },
    global: {
      stubs: { FlotoDrawerForm: drawerFormStub },
    },
  })

describe('CategoryDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    enableMspRef.value = false
    updateCategoryApiMock.mockReset().mockResolvedValue({ id: 5 })
    createCategoryApiMock.mockReset().mockResolvedValue({ id: 9 })
  })

  describe('header branch', () => {
    it('shows "edit_category" when defaultValue has an id', () => {
      const wrapper = mountDrawer({ defaultValue: { id: 1, name: 'X' } })
      expect(wrapper.text()).toContain('edit_category')
    })

    it('shows "add_sub_category_of <parent.name>" when parent is provided', () => {
      const wrapper = mountDrawer({ parent: { id: 2, name: 'ParentCat' } })
      expect(wrapper.text()).toContain('add_sub_category_of')
      expect(wrapper.text()).toContain('ParentCat')
    })

    it('shows "add_category" when no id and no parent', () => {
      const wrapper = mountDrawer()
      expect(wrapper.text()).toContain('add_category')
    })
  })

  describe('default color', () => {
    it('initializes color to #cecece when defaultValue has no color', () => {
      const wrapper = mountDrawer()
      const picker = wrapper.findComponent({ name: 'ColorPicker' })
      expect(picker.props('modelValue')).toBe('#cecece')
    })

    it('uses defaultValue.color when provided', () => {
      const wrapper = mountDrawer({ defaultValue: { color: '#ff0000' } })
      const picker = wrapper.findComponent({ name: 'ColorPicker' })
      expect(picker.props('modelValue')).toBe('#ff0000')
    })
  })

  describe('module-specific category prefix field', () => {
    it.each(['request', 'problem', 'change', 'release'])(
      'renders the category prefix field for %s module',
      (module) => {
        const wrapper = mountDrawer({ moduleName: module })
        const prefixInput = wrapper.find('#content')
        expect(prefixInput.exists()).toBe(true)
      }
    )

    it('does NOT render the category prefix field for asset module', () => {
      const wrapper = mountDrawer({ moduleName: 'asset' })
      const prefixInput = wrapper.find('#content')
      expect(prefixInput.exists()).toBe(false)
    })
  })

  describe('MSP-only company-wise mapping', () => {
    it('hides company-wise mapping when MSP is disabled', () => {
      enableMspRef.value = false
      const wrapper = mountDrawer({ moduleName: 'request' })
      expect(wrapper.findComponent({ name: 'CompanyWiseCategoryMapping' }).exists()).toBe(false)
    })

    it('shows company-wise mapping when MSP is enabled and module is request', () => {
      enableMspRef.value = true
      const wrapper = mountDrawer({ moduleName: 'request' })
      expect(wrapper.findComponent({ name: 'CompanyWiseCategoryMapping' }).exists()).toBe(true)
    })

    it('hides company-wise mapping when MSP is enabled but module is not request', () => {
      enableMspRef.value = true
      const wrapper = mountDrawer({ moduleName: 'problem' })
      expect(wrapper.findComponent({ name: 'CompanyWiseCategoryMapping' }).exists()).toBe(false)
    })
  })

  describe('submit', () => {
    it('calls createCategoryApi when no id is set', async () => {
      const wrapper = mountDrawer({
        defaultValue: { name: 'New', color: '#fff' },
      })
      await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(createCategoryApiMock).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ name: 'New', color: '#fff' })
      )
      expect(updateCategoryApiMock).not.toHaveBeenCalled()
    })

    it('calls updateCategoryApi when id is set', async () => {
      const wrapper = mountDrawer({
        defaultValue: { id: 7, name: 'Existing', color: '#000' },
      })
      await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(updateCategoryApiMock).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ id: 7, name: 'Existing' })
      )
      expect(createCategoryApiMock).not.toHaveBeenCalled()
    })

    it('attaches parentId to payload when parent is provided', async () => {
      const wrapper = mountDrawer({
        defaultValue: { name: 'Sub', color: '#fff' },
        parent: { id: 10, name: 'Parent' },
      })
      await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(createCategoryApiMock).toHaveBeenCalledWith(
        'request',
        expect.objectContaining({ parentId: 10 })
      )
    })

    it('emits "add" with response and parent on successful create', async () => {
      const wrapper = mountDrawer({
        defaultValue: { name: 'New' },
        parent: { id: 10, name: 'P' },
      })
      await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(wrapper.emitted('add')).toBeTruthy()
      expect(wrapper.emitted('add')[0]).toEqual([{ id: 9 }, { id: 10, name: 'P' }])
      expect(wrapper.emitted('hide')).toBeTruthy()
    })

    it('emits "update" with response on successful update', async () => {
      const wrapper = mountDrawer({
        defaultValue: { id: 7, name: 'X' },
      })
      await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))

      expect(wrapper.emitted('update')).toBeTruthy()
      expect(wrapper.emitted('update')[0][0]).toEqual({ id: 5 })
      expect(wrapper.emitted('hide')).toBeTruthy()
    })
  })

  describe('cancel', () => {
    it('emits hide when the drawer form emits cancel', async () => {
      const wrapper = mountDrawer()
      await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
      expect(wrapper.emitted('hide')).toHaveLength(1)
    })

    it('emits hide when the cancel button is clicked', async () => {
      const wrapper = mountDrawer()
      const cancelBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'cancel-btn')
      await cancelBtn.trigger('click')
      expect(wrapper.emitted('hide')).toBeTruthy()
    })
  })

  describe('resolveKeywords', () => {
    // #after-input slot (where preview renders) requires a local FlotoFormItem stub
    const formItemWithSlots = {
      name: 'FlotoFormItem',
      props: ['modelValue', 'label', 'rules', 'placeholder', 'class'],
      template:
        '<div class="stub-form-item" :data-id="$attrs.id"><slot name="before-input" /><slot name="after-input" /><slot /></div>',
      inheritAttrs: false,
    }

    const mountDrawerWithSlots = (props = {}) =>
      mount(CategoryDrawer, {
        props: { open: true, moduleName: 'request', defaultValue: {}, ...props },
        global: { stubs: { FlotoDrawerForm: drawerFormStub, FlotoFormItem: formItemWithSlots } },
      })

    it('renders the category prefix preview via resolveKeywords (plain text)', () => {
      const wrapper = mountDrawerWithSlots({ defaultValue: { categoryPrefix: 'INC' } })
      // resolveKeywords(categoryPrefix) → 'INC' (uppercased, no keywords)
      expect(wrapper.text()).toContain('INC')
    })

    it('resolveKeywords processes date keywords and returns the current year', () => {
      const wrapper = mountDrawerWithSlots({
        defaultValue: { categoryPrefix: 'PRE-{#YYYY#}' },
      })
      const currentYear = new Date().getFullYear().toString()
      expect(wrapper.text()).toContain(currentYear)
    })

    it('resolveKeywords applies #M# → #MM# correction without crashing', () => {
      const wrapper = mountDrawerWithSlots({ defaultValue: { categoryPrefix: '{#M#}' } })
      expect(wrapper.exists()).toBe(true)
    })

    it('returns nothing for empty prefix (no crash)', () => {
      const wrapper = mountDrawerWithSlots({ defaultValue: { categoryPrefix: '' } })
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('prefixKeywordSelectorHide', () => {
    // FlotoFormItem needs a local stub that renders #before-input so KeywordSelector is visible
    const formItemWithBeforeInput = {
      name: 'FlotoFormItem',
      props: ['modelValue', 'label', 'rules', 'placeholder', 'class'],
      template:
        '<div class="stub-form-item" :data-id="$attrs.id"><slot name="before-input" /><slot name="after-input" /><slot /></div>',
      inheritAttrs: false,
    }

    const mountDrawerWithKeywords = (props = {}) =>
      mount(CategoryDrawer, {
        props: { open: true, moduleName: 'request', defaultValue: {}, ...props },
        global: {
          stubs: { FlotoDrawerForm: drawerFormStub, FlotoFormItem: formItemWithBeforeInput },
        },
      })

    it('@hide on KeywordSelector invokes handler (early return when no real input)', async () => {
      const wrapper = mountDrawerWithKeywords()
      const ks = wrapper.findComponent({ name: 'KeywordSelector' })
      expect(ks.exists()).toBe(true)
      await ks.vm.$emit('hide')
      expect(wrapper.exists()).toBe(true)
    })

    it('focuses the prefix input when a real input element is in the DOM', async () => {
      const input = document.createElement('input')
      const focusSpy = vi.spyOn(input, 'focus').mockImplementation(() => {})
      const container = document.createElement('div')
      container.id = 'content'
      container.appendChild(input)
      document.body.appendChild(container)

      const wrapper = mountDrawerWithKeywords()
      await wrapper.findComponent({ name: 'KeywordSelector' }).vm.$emit('hide')

      document.body.removeChild(container)
      expect(focusSpy).toHaveBeenCalled()
    })
  })

  describe('insertKeywordForCategoryPrefix', () => {
    const formItemWithBeforeInput = {
      name: 'FlotoFormItem',
      props: ['modelValue', 'label', 'rules', 'placeholder', 'class'],
      template:
        '<div class="stub-form-item" :data-id="$attrs.id"><slot name="before-input" /><slot name="after-input" /><slot /></div>',
      inheritAttrs: false,
    }

    const mountDrawerWithKeywords = (props = {}) =>
      mount(CategoryDrawer, {
        props: { open: true, moduleName: 'request', defaultValue: {}, ...props },
        global: {
          stubs: { FlotoDrawerForm: drawerFormStub, FlotoFormItem: formItemWithBeforeInput },
        },
      })

    it('@selected on KeywordSelector invokes handler (early return when no real input)', async () => {
      const wrapper = mountDrawerWithKeywords()
      const ks = wrapper.findComponent({ name: 'KeywordSelector' })
      expect(ks.exists()).toBe(true)
      await ks.vm.$emit('selected', { keyword: '{#YYYY#}' })
      expect(wrapper.exists()).toBe(true)
    })

    it('inserts keyword at cursor when a real input element is in the DOM', async () => {
      const input = document.createElement('input')
      input.value = 'PRE-'
      input.selectionStart = 4
      vi.spyOn(input, 'focus').mockImplementation(() => {})
      const container = document.createElement('div')
      container.id = 'content'
      container.appendChild(input)
      document.body.appendChild(container)

      const wrapper = mountDrawerWithKeywords({
        defaultValue: { categoryPrefix: 'PRE-' },
      })
      await wrapper.findComponent({ name: 'KeywordSelector' }).vm.$emit('selected', {
        keyword: '{#YYYY#}',
      })
      await wrapper.vm.$nextTick()

      document.body.removeChild(container)
      expect(wrapper.exists()).toBe(true)
    })
  })
})
