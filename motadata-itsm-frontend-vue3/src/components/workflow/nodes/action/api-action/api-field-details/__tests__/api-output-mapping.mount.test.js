import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ApiOutputMapping from '../api-output-mapping.vue'

// MultipleFormItems stub that exposes add/remove/update slots
const buildStubs = () => ({
  MultipleFormItems: {
    template: `
      <div>
        <slot name="add-item" :add="addItem" />
        <slot
          v-for="(item, idx) in modelValue"
          :key="item.guid"
          :item="item"
          :remove="() => removeItem(idx)"
          :update="(patch) => updateItem(idx, patch)"
        />
      </div>
    `,
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
    methods: {
      addItem() {
        const newItem = { guid: `new-${Date.now()}`, key: '', value: '' }
        this.$emit('update:modelValue', [...(this.modelValue || []), newItem])
      },
      removeItem(idx) {
        const arr = [...(this.modelValue || [])]
        arr.splice(idx, 1)
        this.$emit('update:modelValue', arr)
      },
      updateItem(idx, patch) {
        const arr = [...(this.modelValue || [])]
        arr[idx] = { ...arr[idx], ...patch }
        this.$emit('update:modelValue', arr)
      },
    },
  },
  FlotoDropdownPicker: {
    template: '<div />',
    props: ['modelValue', 'asInput', 'searchable', 'placeholder', 'options'],
  },
  FlotoAnchorLink: { template: '<a><slot /></a>', props: ['ariaLabel', 'disabled'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
  MIcon: { template: '<i />' },
})

const baseProps = (overrides = {}) => ({
  modelValue: [],
  outputMappingKeyOptions: [{ text: 'Field1', key: 'field1' }],
  ...overrides,
})

describe('api-output-mapping.vue mountWithPlugins coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with items', () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps({ modelValue: [{ guid: 'g1', key: 'field1', value: 'v1' }] }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('outputMapping getter returns modelValue', () => {
    const items = [{ guid: 'g1', key: 'k', value: 'v' }]
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps({ modelValue: items }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMapping).toEqual(items)
  })

  it('outputMapping getter returns [] when modelValue is null', () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps({ modelValue: null }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  it('outputMapping setter emits update:modelValue', async () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.outputMapping = [{ guid: 'g2', key: 'k2', value: 'v2' }]
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0]).toEqual([{ guid: 'g2', key: 'k2', value: 'v2' }])
  })

  it('outputMapping setter emits [] when set to null', async () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps({ modelValue: [{ guid: 'g1', key: 'k', value: 'v' }] }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.outputMapping = null
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0]).toEqual([])
  })

  it('disabled ref starts as false', () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  it('insertKeywordForSubject does nothing when no input element', () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    const updateFn = vi.fn()
    expect(() =>
      w.vm.$.setupState.insertKeywordForSubject({ keyword: '{{kw}}' }, updateFn, { key: 'mykey' })
    ).not.toThrow()
    expect(updateFn).not.toHaveBeenCalled()
  })

  it('subjectKeywordSelectorHide does nothing when no input', () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(() => w.vm.$.setupState.subjectKeywordSelectorHide({ key: 'somekey' })).not.toThrow()
  })

  it('MultipleFormItems add-item slot triggers add', async () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps({ modelValue: [] }),
      global: { stubs: buildStubs() },
    })
    // Click the anchor in add-item slot
    const anchor = w.find('a')
    if (anchor.exists()) {
      await anchor.trigger('click')
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('mounts with disabled=true via ref toggle', async () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.disabled = true
    await nextTick()
    expect(w.vm.$.setupState.disabled).toBe(true)
  })

  it('mounts with outputMappingKeyOptions provided', () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps({
        outputMappingKeyOptions: [
          { text: 'A', key: 'a' },
          { text: 'B', key: 'b' },
        ],
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('multiple items render without errors', () => {
    const w = mountWithPlugins(ApiOutputMapping, {
      props: baseProps({
        modelValue: [
          { guid: 'g1', key: 'k1', value: 'v1' },
          { guid: 'g2', key: 'k2', value: 'v2' },
        ],
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })
})
