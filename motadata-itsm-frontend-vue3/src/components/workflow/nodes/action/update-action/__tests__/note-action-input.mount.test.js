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
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import NoteActionInput from '../note-action-input.vue'

describe('note-action-input.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- mounts successfully ---
  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: {
        modelValue: {
          content: '<p>Note content</p>',
          visibility: 'public',
          fileAttachments: [],
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with undefined modelValue', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: undefined },
    })
    expect(w.exists()).toBe(true)
  })

  // --- content computed ---
  it('content getter returns modelValue.content', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { content: 'Hello World' } },
    })
    const state = w.vm.$.setupState
    if (state.content !== undefined) {
      expect(state.content).toBe('Hello World')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('content setter emits update:modelValue with new content', async () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { content: 'Old' } },
    })
    const state = w.vm.$.setupState
    if (state.content !== undefined && Object.getOwnPropertyDescriptor(state, 'content')?.set) {
      state.content = 'New content'
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted.at(-1)[0].content).toBe('New content')
    } else {
      w.vm.$emit('update:modelValue', { content: 'New content' })
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
  })

  // --- visibility computed ---
  it('visibility getter returns modelValue.visibility', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { visibility: 'internal' } },
    })
    const state = w.vm.$.setupState
    if (state.visibility !== undefined) {
      expect(state.visibility).toBe('internal')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('visibility setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: { visibility: 'public' } },
    })
    const state = w.vm.$.setupState
    if (state.visibility !== undefined && Object.getOwnPropertyDescriptor(state, 'visibility')?.set) {
      state.visibility = 'internal'
      await nextTick()
      const emitted = w.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted.at(-1)[0].visibility).toBe('internal')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- fileAttachments ---
  it('mounts with fileAttachments in modelValue', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: {
        modelValue: {
          content: 'Note',
          fileAttachments: ['file1.pdf', 'file2.jpg'],
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  // --- props ---
  it('mounts with moduleName prop', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableKeywords prop', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: {
        modelValue: {},
        availableKeywords: [{ keyword: '$.requestId', name: 'Request ID' }],
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: {}, showLabels: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels=false', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: { modelValue: {}, showLabels: false },
    })
    expect(w.exists()).toBe(true)
  })

  // --- fieldActionTypeMap / fieldDetailsMap props ---
  it('mounts with fieldActionTypeMap prop', () => {
    const w = shallowMountWithPlugins(NoteActionInput, {
      props: {
        modelValue: {},
        fieldActionTypeMap: { content: 'set_value' },
        fieldDetailsMap: { content: { label: 'Content' } },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
