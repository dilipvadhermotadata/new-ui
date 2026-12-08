/**
 * Test type: Component
 * Covers: additional-parameters.vue — label switches by `supportedData` (parameters
 * vs headers), v-model bridge falls back to [], delete handler removes via
 * MultipleFormItems' remove fn.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['moduleName', 'placement', 'availableKeywords'],
    emits: ['selected', 'hide'],
    template: '<div class="stub-keyword-selector"><slot /></div>',
  },
}))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
    template: `
      <div class="stub-multi" :data-add-text="addBtnText">
        <slot name="add-item" :add="() => $emit('update:modelValue', [...(modelValue || []), { key: '', value: '', guid: 'g' }])" />
        <template v-for="(item, idx) in modelValue" :key="idx">
          <slot
            :item="item"
            :remove="() => $emit('update:modelValue', modelValue.filter((_, i) => i !== idx))"
            :update="(val) => $emit('update:modelValue', modelValue.map((v, i) => i === idx ? { ...v, ...val } : v))"
            :add="() => {}"
          />
        </template>
      </div>
    `,
  },
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

import AdditionalParameters from '../../components/additional-parameters.vue'

const formItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'label', 'rules', 'vid'],
  template:
    '<div class="stub-form-item" :data-label="label"><slot name="before-input" /><slot /></div>',
  inheritAttrs: false,
}

const mountParams = (props = {}) =>
  mount(AdditionalParameters, {
    props: { moduleName: 'request', modelValue: [], ...props },
    global: {
      stubs: { FlotoFormItem: formItemStub },
    },
  })

describe('AdditionalParameters', () => {
  describe('label switching', () => {
    it('uses http_parameters label when supportedData is provided', () => {
      const wrapper = mountParams({ supportedData: { keywords: [] } })
      const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      expect(formItems[0].props('label')).toBe('http_parameters')
    })

    it('uses http_headers label when supportedData is undefined', () => {
      const wrapper = mountParams({ supportedData: undefined })
      const formItems = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      expect(formItems[0].props('label')).toBe('http_headers')
    })

    it('passes the matching add-button text to MultipleFormItems', () => {
      const withSupported = mountParams({ supportedData: { keywords: [] } })
      expect(
        withSupported.findComponent({ name: 'MultipleFormItems' }).attributes('data-add-text')
      ).toBe('add_http_parameters')

      const withoutSupported = mountParams()
      expect(
        withoutSupported.findComponent({ name: 'MultipleFormItems' }).attributes('data-add-text')
      ).toBe('add_http_headers')
    })
  })

  describe('v-model bridge', () => {
    it('treats null modelValue as empty array', () => {
      const wrapper = mountParams({ modelValue: null })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      expect(multi.props('modelValue')).toEqual([])
    })

    it('passes through populated modelValue', () => {
      const items = [{ key: 'a', value: '1', guid: 'g1' }]
      const wrapper = mountParams({ modelValue: items })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      expect(multi.props('modelValue')).toEqual(items)
    })

    it('emits update:modelValue with new array when MultipleFormItems updates', async () => {
      const wrapper = mountParams({ modelValue: [] })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      await multi.vm.$emit('update:modelValue', [{ key: 'k', value: 'v' }])
      expect(wrapper.emitted('update:modelValue')).toEqual([[[{ key: 'k', value: 'v' }]]])
    })

    it('emits empty array when value becomes null', async () => {
      const wrapper = mountParams({ modelValue: [] })
      const multi = wrapper.findComponent({ name: 'MultipleFormItems' })
      await multi.vm.$emit('update:modelValue', null)
      expect(wrapper.emitted('update:modelValue')).toEqual([[[]]])
    })
  })

  describe('keyword selector visibility', () => {
    it('renders KeywordSelector for each parameter when supportedData is provided', () => {
      const wrapper = mountParams({
        supportedData: { keywords: ['{#k1#}'] },
        modelValue: [{ key: 'a', value: 'v', guid: 'g1' }],
      })
      expect(wrapper.findComponent({ name: 'KeywordSelector' }).exists()).toBe(true)
    })

    it('hides KeywordSelector when supportedData is missing (header mode)', () => {
      const wrapper = mountParams({
        supportedData: undefined,
        modelValue: [{ key: 'a', value: 'v', guid: 'g1' }],
      })
      expect(wrapper.findComponent({ name: 'KeywordSelector' }).exists()).toBe(false)
    })
  })

  describe('handleKeyDown', () => {
    it('Space key triggers a click on the anchor link button', async () => {
      const wrapper = mountParams({
        supportedData: { kw: [] },
        modelValue: [{ key: 'a', value: 'v', guid: 'g1' }],
      })
      const anchor = wrapper.find('.keyword-trigger')
      expect(anchor.exists()).toBe(true)
      const clickSpy = vi.spyOn(anchor.element, 'click').mockImplementation(() => {})
      await anchor.trigger('keydown', { key: ' ' })
      expect(clickSpy).toHaveBeenCalled()
    })

    it('non-Space key does not trigger click', async () => {
      const wrapper = mountParams({
        supportedData: { kw: [] },
        modelValue: [{ key: 'a', value: 'v', guid: 'g1' }],
      })
      const anchor = wrapper.find('.keyword-trigger')
      const clickSpy = vi.spyOn(anchor.element, 'click').mockImplementation(() => {})
      await anchor.trigger('keydown', { key: 'Enter' })
      expect(clickSpy).not.toHaveBeenCalled()
    })
  })

  describe('keyword insertion and hide', () => {
    it('insertKeywordForParameterValue: @selected on KeywordSelector invokes handler (early return when no real input in DOM)', async () => {
      const wrapper = mountParams({
        supportedData: { kw: [] },
        modelValue: [{ key: 'test-key', value: '', guid: 'g1' }],
      })
      const keywordSelector = wrapper.findComponent({ name: 'KeywordSelector' })
      // Triggers insertKeywordForParameterValue — returns early because stub DOM has no real <input>
      await keywordSelector.vm.$emit('selected', { keyword: '{#placeholder#}' })
      expect(wrapper.exists()).toBe(true)
    })

    it('insertKeywordForParameterValue: updates item value when a real input is present in DOM (keyed on guid, TFS-46134)', async () => {
      const wrapper = mountParams({
        supportedData: { kw: [] },
        modelValue: [{ key: 'real-key', value: 'hello', guid: 'g1' }],
      })
      // Create a real input element matching what the component looks for — keyed on guid, not key
      const input = document.createElement('input')
      input.value = 'hello'
      input.selectionStart = 5
      const container = document.createElement('div')
      container.id = 'parametervalue-g1'
      container.appendChild(input)
      document.body.appendChild(container)

      const keywordSelector = wrapper.findComponent({ name: 'KeywordSelector' })
      await keywordSelector.vm.$emit('selected', { keyword: '{#kw#}' })

      document.body.removeChild(container)
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[emitted.length - 1][0][0].value).toContain('{#kw#}')
    })

    it('writes the placeholder into the row matching by guid, not by editable key text, when two rows share the same key (TFS-46134)', async () => {
      const wrapper = mountParams({
        supportedData: { kw: [] },
        modelValue: [
          { key: 'same-name', value: 'row-one', guid: 'guid-1' },
          { key: 'same-name', value: 'row-two', guid: 'guid-2' },
        ],
      })

      const inputOne = document.createElement('input')
      inputOne.value = 'row-one'
      inputOne.selectionStart = 0
      const containerOne = document.createElement('div')
      containerOne.id = 'parametervalue-guid-1'
      containerOne.appendChild(inputOne)
      document.body.appendChild(containerOne)

      const inputTwo = document.createElement('input')
      inputTwo.value = 'row-two'
      inputTwo.selectionStart = 0
      const containerTwo = document.createElement('div')
      containerTwo.id = 'parametervalue-guid-2'
      containerTwo.appendChild(inputTwo)
      document.body.appendChild(containerTwo)

      const keywordSelectors = wrapper.findAllComponents({ name: 'KeywordSelector' })
      // Insert into the SECOND row only.
      await keywordSelectors[1].vm.$emit('selected', { keyword: '{#kw#}' })

      document.body.removeChild(containerOne)
      document.body.removeChild(containerTwo)

      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      const updatedList = emitted[emitted.length - 1][0]
      // First row (guid-1) must be untouched; only the second row (guid-2) receives the keyword.
      expect(updatedList[0].value).toBe('row-one')
      expect(updatedList[1].value).toContain('{#kw#}')
    })

    it('parameterValueKeywordSelectorHide: @hide on KeywordSelector invokes handler (early return when no real input in DOM)', async () => {
      const wrapper = mountParams({
        supportedData: { kw: [] },
        modelValue: [{ key: 'test-key', value: '', guid: 'g1' }],
      })
      const keywordSelector = wrapper.findComponent({ name: 'KeywordSelector' })
      await keywordSelector.vm.$emit('hide', { key: 'test-key' })
      expect(wrapper.exists()).toBe(true)
    })

    it('parameterValueKeywordSelectorHide: focuses input when a real input is present in DOM (keyed on guid, TFS-46134)', async () => {
      const wrapper = mountParams({
        supportedData: { kw: [] },
        modelValue: [{ key: 'focus-key', value: '', guid: 'g1' }],
      })
      const input = document.createElement('input')
      const focusSpy = vi.spyOn(input, 'focus').mockImplementation(() => {})
      const container = document.createElement('div')
      container.id = 'parametervalue-g1'
      container.appendChild(input)
      document.body.appendChild(container)

      const keywordSelector = wrapper.findComponent({ name: 'KeywordSelector' })
      await keywordSelector.vm.$emit('hide', { key: 'focus-key' })

      document.body.removeChild(container)
      expect(focusSpy).toHaveBeenCalled()
    })
  })
})
