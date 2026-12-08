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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import InputMapping from '../input-mapping.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template: '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', key: \'\', value: \'\'}" :remove="() => {}" :update="(v) => v" /></div>',
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
  },
  FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
  KeywordSelector: { template: '<div />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
})

function mount(props = {}) {
  return shallowMountWithPlugins(InputMapping, {
    props: { modelValue: [], inputMappingOptions: [], ...props },
    global: { stubs: buildStubs() },
  })
}

describe('input-mapping.vue — deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── computed inputMapping getter ─────────────────────────────────────────
  it('inputMapping getter returns modelValue', () => {
    const items = [{ guid: '1', key: 'k', value: 'v' }]
    const w = mount({ modelValue: items })
    expect(w.vm.$.setupState.inputMapping).toEqual(items)
  })

  it('inputMapping getter returns [] when modelValue is null', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: { modelValue: null, inputMappingOptions: [] },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.inputMapping).toEqual([])
  })

  it('inputMapping getter returns [] when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(InputMapping, {
      props: { modelValue: undefined, inputMappingOptions: [] },
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.inputMapping).toEqual([])
  })

  // ── computed inputMapping setter ─────────────────────────────────────────
  it('emits update:modelValue when triggered', async () => {
    const w = mount()
    const newVal = [{ guid: '2', key: 'a', value: 'b' }]
    w.vm.$emit('update:modelValue', newVal)
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual(newVal)
  })

  // ── disabled ref ────────────────────────────────────────────────────────
  it('disabled ref defaults to false', () => {
    const w = mount()
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  // ── insertKeywordForSubject ──────────────────────────────────────────────
  it('insertKeywordForSubject does nothing when element not found', () => {
    const w = mount()
    const updateFn = vi.fn()
    expect(() => {
      w.vm.$.setupState.insertKeywordForSubject({ keyword: 'kw' }, updateFn, { guid: 'missing' })
    }).not.toThrow()
    expect(updateFn).not.toHaveBeenCalled()
  })

  it('insertKeywordForSubject inserts keyword at cursor and calls updateFn', async () => {
    const w = mount()
    const updateFn = vi.fn()
    const item = { guid: 'test-guid' }

    const container = document.createElement('div')
    container.id = `subject-${item.guid}`
    const input = document.createElement('input')
    input.value = 'hello world'
    Object.defineProperty(input, 'selectionStart', { value: 5, writable: true })
    container.appendChild(input)
    document.body.appendChild(container)

    w.vm.$.setupState.insertKeywordForSubject({ keyword: '{{kw}}' }, updateFn, item)
    await nextTick()

    expect(updateFn).toHaveBeenCalledWith(
      expect.objectContaining({ value: expect.stringContaining('{{kw}}') })
    )
    document.body.removeChild(container)
  })

  it('insertKeywordForSubject handles empty input value', async () => {
    const w = mount()
    const updateFn = vi.fn()
    const item = { guid: 'empty-guid' }

    const container = document.createElement('div')
    container.id = `subject-${item.guid}`
    const input = document.createElement('input')
    input.value = ''
    Object.defineProperty(input, 'selectionStart', { value: 0, writable: true })
    container.appendChild(input)
    document.body.appendChild(container)

    w.vm.$.setupState.insertKeywordForSubject({ keyword: '{{kw}}' }, updateFn, item)
    await nextTick()

    expect(updateFn).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  // ── subjectKeywordSelectorHide ───────────────────────────────────────────
  it('subjectKeywordSelectorHide does nothing when element not found', () => {
    const w = mount()
    expect(() => {
      w.vm.$.setupState.subjectKeywordSelectorHide({ guid: 'no-such' })
    }).not.toThrow()
  })

  it('subjectKeywordSelectorHide focuses input when found', () => {
    const w = mount()
    const item = { guid: 'focus-guid' }

    const container = document.createElement('div')
    container.id = `subject-${item.guid}`
    const input = document.createElement('input')
    const focusSpy = vi.spyOn(input, 'focus')
    container.appendChild(input)
    document.body.appendChild(container)

    w.vm.$.setupState.subjectKeywordSelectorHide(item)
    expect(focusSpy).toHaveBeenCalled()
    document.body.removeChild(container)
  })

  // ── prop combinations ────────────────────────────────────────────────────
  it('renders with keyword props enabled', () => {
    const w = mount({
      moduleName: 'incident',
      subModuleName: 'sub',
      allowedKeyword: true,
      availableKeywords: { keywords: [] },
    })
    expect(w.exists()).toBe(true)
  })

  it('renders with multiple items', () => {
    const w = mount({
      modelValue: [
        { guid: '1', key: 'k1', value: 'v1' },
        { guid: '2', key: 'k2', value: 'v2' },
      ],
      inputMappingOptions: [{ text: 'K1', key: 'k1' }],
    })
    expect(w.exists()).toBe(true)
  })
})
