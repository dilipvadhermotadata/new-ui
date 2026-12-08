import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('vue-codemirror', () => ({
  Codemirror: {
    name: 'Codemirror',
    props: ['modelValue', 'extensions', 'disabled', 'style'],
    emits: ['update:model-value'],
    template: '<div class="mock-codemirror"><slot /></div>',
  },
}))

vi.mock('codemirror', () => ({
  basicSetup: 'basicSetup',
}))

vi.mock('@codemirror/view', () => ({
  EditorView: { lineWrapping: 'lineWrapping' },
}))

vi.mock('@codemirror/state', () => ({
  EditorState: { readOnly: { of: (val) => `readOnly:${val}` } },
}))

vi.mock('@codemirror/lang-html', () => ({
  html: () => 'lang-html',
}))

vi.mock('@codemirror/lang-javascript', () => ({
  javascript: () => 'lang-javascript',
}))

vi.mock('@codemirror/lang-sql', () => ({
  sql: () => 'lang-sql',
}))

vi.mock('@codemirror/lang-xml', () => ({
  xml: () => 'lang-xml',
}))

vi.mock('@codemirror/theme-one-dark', () => ({
  oneDark: 'oneDark',
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({}),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    theme: { value: 'light_theme' },
  }),
}))

import CodeEditor from '@components/code-editor.vue'

describe('CodeEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(CodeEditor)
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('.mock-codemirror').exists()).toBe(true)
  })

  it('currentValue uses modelValue when provided', () => {
    const wrapper = mount(CodeEditor, {
      props: { modelValue: '<h1>Hello</h1>' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.currentValue).toBe('<h1>Hello</h1>')
  })

  it('currentValue falls back to value prop', () => {
    const wrapper = mount(CodeEditor, {
      props: { value: '<p>Fallback</p>' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.currentValue).toBe('<p>Fallback</p>')
  })

  it('modelValue takes priority over value', () => {
    const wrapper = mount(CodeEditor, {
      props: { modelValue: 'primary', value: 'fallback' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.currentValue).toBe('primary')
  })

  it('onCodeChange emits update:modelValue and change', () => {
    const wrapper = mount(CodeEditor)
    const state = wrapper.vm.$.setupState
    state.onCodeChange('new code')
    expect(wrapper.emitted('update:modelValue')).toEqual([['new code']])
    expect(wrapper.emitted('change')).toEqual([['new code']])
  })

  it('extensions include basicSetup and lineWrapping', () => {
    const wrapper = mount(CodeEditor)
    const state = wrapper.vm.$.setupState
    expect(state.extensions).toContain('basicSetup')
    expect(state.extensions).toContain('lineWrapping')
  })

  it('extensions include html by default', () => {
    const wrapper = mount(CodeEditor)
    const state = wrapper.vm.$.setupState
    expect(state.extensions).toContain('lang-html')
  })

  it('extensions use javascript when mode is javascript', () => {
    const wrapper = mount(CodeEditor, {
      props: { options: { mode: 'javascript' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.extensions).toContain('lang-javascript')
  })

  it('extensions use sql when mode is sql', () => {
    const wrapper = mount(CodeEditor, {
      props: { options: { mode: 'sql' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.extensions).toContain('lang-sql')
  })

  it('extensions use xml when mode is xml', () => {
    const wrapper = mount(CodeEditor, {
      props: { options: { mode: 'xml' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.extensions).toContain('lang-xml')
  })

  it('extensions include readOnly when disabled', () => {
    const wrapper = mount(CodeEditor, {
      props: { disabled: true },
    })
    const state = wrapper.vm.$.setupState
    expect(state.extensions).toContain('readOnly:true')
  })

  it('extensions do not include readOnly when not disabled', () => {
    const wrapper = mount(CodeEditor, {
      props: { disabled: false },
    })
    const state = wrapper.vm.$.setupState
    expect(state.extensions).not.toContain('readOnly:true')
  })

  it('extensions do not include dark theme in light mode', () => {
    const wrapper = mount(CodeEditor)
    const state = wrapper.vm.$.setupState
    expect(state.extensions).not.toContain('oneDark')
  })
})
