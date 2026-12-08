import { describe, it, expect, vi, beforeEach } from 'vitest'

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
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoteActionInput from '../note-action-input.vue'

describe('note-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('initializes formData with defaults when modelValue is empty', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: {} },
    })
    const state = w.vm.$.setupState
    expect(state.formData.content).toBe('')
    expect(state.formData.visibility).toBe('internal')
    expect(Array.isArray(state.formData.attachments)).toBe(true)
  })

  it('initializes formData with modelValue fields merged in', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { content: 'Hello World', visibility: 'public' } },
    })
    const state = w.vm.$.setupState
    expect(state.formData.content).toBe('Hello World')
    expect(state.formData.visibility).toBe('public')
  })

  it('visibilityOptions contains internal and public', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: {} },
    })
    const opts = w.vm.$.setupState.visibilityOptions
    expect(opts).toHaveLength(2)
    expect(opts.map((o) => o.value)).toContain('internal')
    expect(opts.map((o) => o.value)).toContain('public')
  })

  it('watch formData deep triggers update:modelValue emit', async () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { content: 'A' } },
    })
    w.vm.$.setupState.formData.content = 'B'
    await w.vm.$nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].content).toBe('B')
  })

  it('watch formData emits with updated visibility', async () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { visibility: 'internal' } },
    })
    w.vm.$.setupState.formData.visibility = 'public'
    await w.vm.$nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].visibility).toBe('public')
  })

  it('watch props.modelValue syncs formData', async () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { content: 'Old', visibility: 'internal' } },
    })
    await w.setProps({ modelValue: { content: 'New', visibility: 'public' } })
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.formData.content).toBe('New')
    expect(w.vm.$.setupState.formData.visibility).toBe('public')
  })

  it('watch props.modelValue merges partial updates', async () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { content: 'Hello', visibility: 'internal', attachments: [] } },
    })
    await w.setProps({ modelValue: { content: 'Hello', visibility: 'public' } })
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.formData.visibility).toBe('public')
  })

  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: {}, showLabels: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all optional props', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: {
        modelValue: { content: 'C', visibility: 'public', attachments: [{ id: 1 }] },
        showLabels: true,
        availableKeywords: [{ keyword: '$.field', name: 'Field' }],
        moduleName: 'request',
        subModuleName: 'sub',
        keywordPlacement: 'bottomLeft',
        fieldActionTypeMap: { f: 'set' },
        fieldDetailsMap: { f: {} },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with visibility=public from start', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { visibility: 'public' } },
    })
    expect(w.vm.$.setupState.formData.visibility).toBe('public')
  })
})
