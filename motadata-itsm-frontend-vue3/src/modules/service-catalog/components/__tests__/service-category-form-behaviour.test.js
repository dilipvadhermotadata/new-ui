import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

const ctl = vi.hoisted(() => ({ msp: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/msp-config', async () => {
  const { ref } = await import('vue')
  ctl.msp = ref(false)
  return { useMspConfigComputed: () => ({ enableMsp: ctl.msp }) }
})
vi.mock('@/components/email-keywords/keyword-selector.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'KeywordSelector',
      props: ['availableKeywords', 'moduleName'],
      emits: ['selected', 'hide'],
      setup:
        (_, { slots }) =>
        () =>
          h('div', slots.default?.()),
    }),
  }
})
vi.mock('@/components/data-picker/company-picker.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'CompanyPicker',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      setup: () => () => h('div'),
    }),
  }
})
vi.mock('@/modules/category/components/company-wise-category-mapping.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'CompanyWiseCategoryMapping',
      props: ['value', 'moduleName', 'allowedCompanyIds', 'availableCompanyCategoryKeywords'],
      emits: ['change'],
      setup: () => () => h('div'),
    }),
  }
})

import ServiceCategoryForm from '../service-category-form.vue'

describe('ServiceCategoryForm behaviour', () => {
  const wrappers = []
  const mountIt = (folder = {}, props = {}) => {
    const w = mount(ServiceCategoryForm, {
      attachTo: document.body,
      props: { folder: { id: 1, accessLevel: 'public', ...folder }, ...props },
      global: { stubs: { FlotoFormItem: slotStub('FlotoFormItem') } },
    })
    wrappers.push(w)
    return w
  }
  const rules = (w) => w.vm.$.setupState.validationRules

  beforeEach(() => {
    ctl.msp.value = false
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-03-09T10:00:00'))
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    document.body.innerHTML = ''
    vi.useRealTimers()
  })

  describe('prefix preview and validation', () => {
    it.each([
      ['abc', 'ABC'],
      ['', ''],
      ['IT-{#YYYY#}', 'IT-2026'],
      ['{#M#}/{#D#}', '03/09'],
      ['A{#YY#}B{#MM#}', 'A26B03'],
      ['x{##}y', 'XY'],
    ])('previews %j as %j', (categoryPrefix, preview) => {
      const w = mountIt({ categoryPrefix })
      expect(w.vm.$.setupState.resolveKeywords(categoryPrefix)).toBe(preview)
      expect(w.find('span.my-4').text()).toBe(preview)
    })

    it('treats an undefined prefix as empty', () => {
      expect(mountIt().vm.$.setupState.resolveKeywords(undefined)).toBe('')
    })

    it('requires the prefix only for an existing category and always forbids spaces', () => {
      expect(rules(mountIt({ id: 4 }))).toMatchObject({
        required: true,
        string_without_space: true,
      })
      expect(rules(mountIt({ id: 0 }))).toMatchObject({ required: false })
    })

    it('asks for at least 2 characters until the preview is long enough', async () => {
      const w = mountIt({ categoryPrefix: 'A' })
      expect(rules(w)).toHaveProperty('min_value', 2)
      await w.setProps({ folder: { id: 1, categoryPrefix: 'AB' } })
      expect(rules(w)).not.toHaveProperty('min_value')
      expect(rules(w)).not.toHaveProperty('max_value')
    })

    it('caps the preview at 24 characters', async () => {
      const w = mountIt({ categoryPrefix: 'A'.repeat(25) })
      await nextTick()
      expect(rules(w)).toHaveProperty('max_value', 24)
    })
  })

  describe('keyword selector', () => {
    const addInput = (value, caret) => {
      const holder = document.createElement('div')
      holder.id = 'content'
      const input = document.createElement('input')
      input.value = value
      holder.appendChild(input)
      document.body.appendChild(holder)
      input.setSelectionRange(caret, caret)
      return input
    }

    it('is offered for the service catalog and passes available keywords', () => {
      const w = mountIt({}, { availableKeywords: { a: 1 } })
      expect(w.findComponent({ name: 'KeywordSelector' }).props()).toMatchObject({
        availableKeywords: { a: 1 },
        moduleName: 'service_catalog',
      })
    })

    it('is hidden for other modules', () => {
      const w = mountIt({}, { moduleName: 'incident' })
      expect(w.findComponent({ name: 'KeywordSelector' }).exists()).toBe(false)
    })

    it('inserts the selected keyword at the caret, without the delimiters', async () => {
      const w = mountIt({ categoryPrefix: 'ABCD' })
      const input = addInput('ABCD', 2)
      await w.findComponent({ name: 'KeywordSelector' }).vm.$emit('selected', { keyword: '{#YY#}' })
      expect(w.props('folder').categoryPrefix).toBe('AB{#YY#}CD')
      await nextTick()
      expect(document.activeElement).toBe(input)
    })

    it('handles an empty input value', async () => {
      const w = mountIt()
      addInput('', 0)
      await w.findComponent({ name: 'KeywordSelector' }).vm.$emit('selected', { keyword: 'K' })
      expect(w.props('folder').categoryPrefix).toBe('K')
    })

    it('ignores a selection when the input is missing', async () => {
      const w = mountIt({ categoryPrefix: 'A' })
      await w.findComponent({ name: 'KeywordSelector' }).vm.$emit('selected', { keyword: 'K' })
      expect(w.props('folder').categoryPrefix).toBe('A')
    })

    it('refocuses the input on hide and tolerates its absence', async () => {
      const w = mountIt()
      const kw = w.findComponent({ name: 'KeywordSelector' })
      await kw.vm.$emit('hide')
      const input = addInput('', 0)
      await kw.vm.$emit('hide')
      expect(document.activeElement).toBe(input)
    })

    it('SPACE on the trigger clicks the anchor; other keys and non-keyboard events do not', () => {
      const w = mountIt()
      const anchor = w.find('a.keyword-trigger')
      const click = vi.spyOn(anchor.element, 'click')
      const space = new KeyboardEvent('keydown', { key: ' ', cancelable: true, bubbles: true })
      anchor.element.dispatchEvent(space)
      expect(space.defaultPrevented).toBe(true)
      expect(click).toHaveBeenCalledTimes(1)
      anchor.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }))
      w.vm.$.setupState.handleKeyDown({ key: ' ' })
      expect(click).toHaveBeenCalledTimes(1)
    })

    it('SPACE is harmless without an anchor ref', () => {
      const w = mountIt()
      w.vm.$.setupState.anchorLinkRef = null
      const ev = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
      expect(() => w.vm.$.setupState.handleKeyDown(ev)).not.toThrow()
    })
  })

  describe('access level', () => {
    it('shows group and requester pickers only for restricted access', () => {
      expect(
        mountIt({ accessLevel: 'restricted' }).findAllComponents({ name: 'FlotoRequesterPicker' })
      ).toHaveLength(1)
      expect(
        mountIt({ accessLevel: 'public' }).findAllComponents({ name: 'FlotoRequesterPicker' })
      ).toHaveLength(0)
    })

    it('clears selections through resetForm when leaving restricted', async () => {
      const resetForm = vi.fn()
      const folder = { id: 1, accessLevel: 'restricted', requesterIds: [1], requesterGroupIds: [2] }
      const w = mountIt(folder, { resetForm })
      await w.setProps({ folder: { ...folder, accessLevel: 'public' } })
      expect(resetForm).toHaveBeenCalledWith({
        ...folder,
        accessLevel: 'public',
        requesterGroupIds: [],
        requesterIds: [],
      })
    })

    it('emits change with the cleared selections when no resetForm is given', async () => {
      const folder = { id: 1, accessLevel: 'restricted', requesterIds: [1], requesterGroupIds: [2] }
      const w = mountIt(folder)
      await w.setProps({ folder: { ...folder, accessLevel: 'all_logged_user' } })
      expect(w.emitted('change')[0][0]).toMatchObject({
        accessLevel: 'all_logged_user',
        requesterIds: [],
        requesterGroupIds: [],
      })
    })

    it('keeps selections while staying restricted', async () => {
      const resetForm = vi.fn()
      const w = mountIt({ accessLevel: 'restricted' }, { resetForm })
      await w.setProps({ folder: { id: 1, accessLevel: 'restricted', name: 'x' } })
      expect(resetForm).not.toHaveBeenCalled()
    })
  })

  describe('MSP company access', () => {
    it('hides company pickers without MSP', () => {
      const w = mountIt({ companyIds: [1] })
      expect(w.findComponent({ name: 'CompanyPicker' }).exists()).toBe(false)
      expect(w.findComponent({ name: 'CompanyWiseCategoryMapping' }).exists()).toBe(false)
    })

    it('shows the picker under MSP but the mapping only once companies are chosen', () => {
      ctl.msp.value = true
      expect(
        mountIt({ companyIds: [] }).findComponent({ name: 'CompanyWiseCategoryMapping' }).exists()
      ).toBe(false)
      expect(
        mountIt({ companyIds: undefined }).findComponent({ name: 'CompanyPicker' }).exists()
      ).toBe(true)
      const mapping = mountIt(
        { companyIds: [3], companyWisePrefix: [{ a: 1 }] },
        {
          availableKeywords: { k: 1 },
        }
      ).findComponent({ name: 'CompanyWiseCategoryMapping' })
      expect(mapping.props()).toMatchObject({
        value: [{ a: 1 }],
        allowedCompanyIds: [3],
        availableCompanyCategoryKeywords: { k: 1 },
        moduleName: 'service_catalog',
      })
    })

    it('changing companies sets them and drops existing per-company prefixes', async () => {
      ctl.msp.value = true
      const folder = { id: 1, companyIds: [1], companyWisePrefix: [{ a: 1 }] }
      const w = mountIt(folder)
      await w.findComponent({ name: 'CompanyPicker' }).vm.$emit('update:modelValue', [1, 2])
      expect(w.props('folder')).toMatchObject({ companyIds: [1, 2], companyWisePrefix: [] })
    })

    it('changing companies without prefixes just sets them', async () => {
      ctl.msp.value = true
      const w = mountIt({ companyIds: [] })
      await w.findComponent({ name: 'CompanyPicker' }).vm.$emit('update:modelValue', [5])
      expect(w.props('folder').companyIds).toEqual([5])
      expect(w.props('folder').companyWisePrefix).toBeUndefined()
    })

    it('stores per-company prefix mapping changes', async () => {
      ctl.msp.value = true
      const w = mountIt({ companyIds: [3] })
      await w
        .findComponent({ name: 'CompanyWiseCategoryMapping' })
        .vm.$emit('change', [{ companyId: 3, prefix: 'X' }])
      expect(w.props('folder').companyWisePrefix).toEqual([{ companyId: 3, prefix: 'X' }])
    })
  })

  it('handlePrefixChange uppercases through resetForm', () => {
    const resetForm = vi.fn()
    const w = mountIt({ name: 'n' }, { resetForm })
    w.vm.$.setupState.handlePrefixChange('ab')
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'n', categoryPrefix: 'AB' })
    )
  })
})
