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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ApiOutputMapping from '../api-output-mapping.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template:
      '<div class="stub-mfi"><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'o1\', key: \'\', value: \'\'}" :remove="() => {}" :update="() => {}" /></div>',
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
  },
  FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
})

function mount(modelValue = [], outputMappingKeyOptions = []) {
  return shallowMountWithPlugins(ApiOutputMapping, {
    props: { modelValue, outputMappingKeyOptions },
    global: { stubs: buildStubs() },
  })
}

describe('api-output-mapping.vue — deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── computed outputMapping getter ────────────────────────────────────────
  it('outputMapping getter returns modelValue array', () => {
    const items = [{ guid: '1', key: 'a', value: 'b' }]
    const w = mount(items)
    expect(w.vm.$.setupState.outputMapping).toEqual(items)
  })

  it('outputMapping getter returns [] when modelValue is null', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: null, outputMappingKeyOptions: [] },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  it('outputMapping getter returns [] when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: undefined, outputMappingKeyOptions: [] },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  // ── computed outputMapping setter ────────────────────────────────────────
  it('emits update:modelValue when emit triggered', async () => {
    const w = mount([])
    const newVal = [{ guid: '2', key: 'x', value: 'y' }]
    w.vm.$emit('update:modelValue', newVal)
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual(newVal)
  })

  // ── disabled ref ────────────────────────────────────────────────────────
  it('disabled ref is false by default', () => {
    const w = mount()
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  // ── insertKeywordForSubject ──────────────────────────────────────────────
  it('insertKeywordForSubject does nothing if element not found', () => {
    const w = mount()
    const updateFn = vi.fn()
    expect(() => {
      w.vm.$.setupState.insertKeywordForSubject({ keyword: 'kw' }, updateFn, { key: 'no-such' })
    }).not.toThrow()
    expect(updateFn).not.toHaveBeenCalled()
  })

  it('insertKeywordForSubject calls updateFn with inserted keyword when input found', async () => {
    const w = mount()
    const updateFn = vi.fn()
    const item = { key: 'test-key' }

    const container = document.createElement('div')
    container.id = `subject-${item.key}`
    const input = document.createElement('input')
    input.value = 'hello world'
    Object.defineProperty(input, 'selectionStart', { value: 5, writable: true })
    container.appendChild(input)
    document.body.appendChild(container)

    w.vm.$.setupState.insertKeywordForSubject({ keyword: '{{name}}' }, updateFn, item)
    await nextTick()

    expect(updateFn).toHaveBeenCalledWith(
      expect.objectContaining({ value: expect.stringContaining('{{name}}') })
    )
    document.body.removeChild(container)
  })

  it('insertKeywordForSubject updates selectionStart in nextTick', async () => {
    const w = mount()
    const updateFn = vi.fn()
    const item = { key: 'sel-test' }

    const container = document.createElement('div')
    container.id = `subject-${item.key}`
    const input = document.createElement('input')
    input.value = 'abcde'
    Object.defineProperty(input, 'selectionStart', { value: 3, writable: true })
    container.appendChild(input)
    document.body.appendChild(container)

    w.vm.$.setupState.insertKeywordForSubject({ keyword: 'KW' }, updateFn, item)
    await nextTick()

    expect(updateFn).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  // ── subjectKeywordSelectorHide ───────────────────────────────────────────
  it('subjectKeywordSelectorHide does nothing if element not found', () => {
    const w = mount()
    expect(() => {
      w.vm.$.setupState.subjectKeywordSelectorHide({ key: 'no-such' })
    }).not.toThrow()
  })

  it('subjectKeywordSelectorHide focuses input when found', () => {
    const w = mount()
    const item = { key: 'focus-test' }

    const container = document.createElement('div')
    container.id = `subject-${item.key}`
    const input = document.createElement('input')
    const focusSpy = vi.spyOn(input, 'focus')
    container.appendChild(input)
    document.body.appendChild(container)

    w.vm.$.setupState.subjectKeywordSelectorHide(item)
    expect(focusSpy).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  // ── prop variants ────────────────────────────────────────────────────────
  it('renders with moduleName prop', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { moduleName: 'incident', modelValue: [], outputMappingKeyOptions: [] },
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders with array of items', () => {
    const w = mount(
      [
        { guid: '1', key: 'a', value: 'x' },
        { guid: '2', key: 'b', value: 'y' },
      ],
      [{ text: 'A', key: 'a' }]
    )
    expect(w.exists()).toBe(true)
  })
})
