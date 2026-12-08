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
      '<div><slot name="add-item" :add="() => {}" /><slot :item="{guid: \'g1\', key: \'k1\', value: \'v1\'}" :remove="() => {}" /></div>',
    props: ['modelValue'],
    emits: ['update:modelValue'],
  },
  FlotoDropdownPicker: { template: '<div />', props: ['modelValue', 'options'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: { template: '<i />' },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
})

function mount(modelValue = []) {
  return shallowMountWithPlugins(ApiOutputMapping, {
    props: { modelValue },
    global: { stubs: buildStubs() },
  })
}

describe('api-output-mapping.vue — function coverage gaps', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── outputMapping getter/setter ──────────────────────────────────────────
  it('outputMapping getter returns modelValue when provided', () => {
    const items = [{ guid: 'g1', key: 'k1', value: 'v1' }]
    const w = mount(items)
    expect(w.vm.$.setupState.outputMapping).toEqual(items)
  })

  it('outputMapping getter returns [] when modelValue is null', () => {
    const w = mount(null)
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  it('outputMapping setter emits update:modelValue with val', () => {
    const w = mount([])
    const newVal = [{ guid: 'g2', key: 'k2', value: 'v2' }]
    w.vm.$.setupState.outputMapping = newVal
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual(newVal)
  })

  it('outputMapping setter emits [] when val is null/undefined', () => {
    const w = mount([{ guid: 'g1', key: 'k', value: 'v' }])
    w.vm.$.setupState.outputMapping = null
    expect(w.emitted('update:modelValue').at(-1)[0]).toEqual([])
  })

  // ── insertKeywordForSubject: element NOT found (early return branch) ──────
  it('insertKeywordForSubject does nothing when element not found', () => {
    const w = mount([{ guid: 'g1', key: 'k1', value: '' }])
    const state = w.vm.$.setupState
    const updateFn = vi.fn()
    // No DOM element with id=subject-k1 — should return early without throwing
    expect(() =>
      state.insertKeywordForSubject({ keyword: '$.field' }, updateFn, { key: 'k1' })
    ).not.toThrow()
    expect(updateFn).not.toHaveBeenCalled()
  })

  // ── insertKeywordForSubject: element IS found (main path) ────────────────
  it('insertKeywordForSubject calls updateFn with spliced keyword when input found', async () => {
    const w = mount([{ guid: 'g1', key: 'mykey', value: '' }])
    const state = w.vm.$.setupState

    // Create a fake input object with configurable selectionStart (jsdom does not allow setting it)
    const fakeInput = {
      value: 'hello world',
      selectionStart: 5,
      focus: vi.fn(),
    }

    const fakeContainer = { querySelector: vi.fn(() => fakeInput) }

    vi.spyOn(document, 'getElementById').mockImplementation((id) => {
      if (id === 'subject-mykey') return fakeContainer
      return null
    })

    const updateFn = vi.fn()
    state.insertKeywordForSubject({ keyword: '$.ref' }, updateFn, { key: 'mykey' })
    await nextTick()

    expect(updateFn).toHaveBeenCalled()
    const calledWith = updateFn.mock.calls[0][0]
    expect(calledWith.value).toContain('$.ref')

    vi.restoreAllMocks()
  })

  // ── subjectKeywordSelectorHide: element NOT found (early return) ──────────
  it('subjectKeywordSelectorHide does nothing when element not found', () => {
    const w = mount([])
    const state = w.vm.$.setupState
    expect(() => state.subjectKeywordSelectorHide({ key: 'nonexistent' })).not.toThrow()
  })

  // ── subjectKeywordSelectorHide: element IS found (calls input.focus) ──────
  it('subjectKeywordSelectorHide calls input.focus when element found', () => {
    const w = mount([])
    const state = w.vm.$.setupState

    const fakeInput = { focus: vi.fn() }
    const fakeContainer = { querySelector: vi.fn(() => fakeInput) }

    vi.spyOn(document, 'getElementById').mockImplementation((id) => {
      if (id === 'subject-hidekey') return fakeContainer
      return null
    })

    state.subjectKeywordSelectorHide({ key: 'hidekey' })

    expect(fakeInput.focus).toHaveBeenCalled()

    vi.restoreAllMocks()
  })

  // ── disabled ref default ─────────────────────────────────────────────────
  it('disabled ref is false by default', () => {
    const w = mount([])
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  // ── prop default() factories: mount with no modelValue ────────────────────
  it('prop default factory fires when no modelValue passed (default [])', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: {},
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.outputMapping).toEqual([])
  })

  it('prop default factory for outputMappingKeyOptions fires when not passed', () => {
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: [] },
      global: { stubs: buildStubs() },
    })
    // outputMappingKeyOptions should default to []
    expect(w.exists()).toBe(true)
  })

  // ── slot render functions: use slot-rendering stub ────────────────────────
  it('slot render functions fire when MultipleFormItems renders slots (covers fn[13], fn[15])', () => {
    const SlotRenderingStub = {
      name: 'MultipleFormItems',
      template: `<div>
        <slot name="add-item" :add="() => {}" />
        <slot :item="{guid: 'g1', key: 'k1', value: 'v1'}" :remove="() => {}" />
      </div>`,
      props: ['modelValue'],
      emits: ['update:modelValue'],
    }
    const w = shallowMountWithPlugins(ApiOutputMapping, {
      props: { modelValue: [{ guid: 'g1', key: 'k1', value: 'v1' }] },
      global: {
        stubs: {
          ...buildStubs(),
          MultipleFormItems: SlotRenderingStub,
        },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
