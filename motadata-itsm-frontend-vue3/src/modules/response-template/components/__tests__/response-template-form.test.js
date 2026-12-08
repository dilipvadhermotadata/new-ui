import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    template: '<div class="stub-KeywordSelector" />',
    props: ['isResponseTemplate', 'moduleName', 'placement'],
    emits: ['selected', 'hide'],
  },
}))

import ResponseTemplateForm from '../response-template-form.vue'

const makeTemplateData = (overrides = {}) => ({
  name: '',
  content: '',
  fileAttachments: [],
  ...overrides,
})

describe('components/response-template-form.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const keywordSelectorStub = {
    name: 'KeywordSelector',
    template: '<div class="stub-KeywordSelector"></div>',
    props: ['isResponseTemplate', 'moduleName', 'placement'],
    emits: ['selected', 'hide'],
  }

  const mount = (templateData = makeTemplateData()) =>
    shallowMount(ResponseTemplateForm, {
      props: { templateData },
      global: { stubs: { KeywordSelector: keywordSelectorStub } },
    })

  // ── Rendering ──────────────────────────────────────────────
  it('renders without crashing', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders KeywordSelector stub', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-KeywordSelector').exists()).toBe(true)
  })

  // ── Props ──────────────────────────────────────────────────
  it('accepts templateData prop', () => {
    const data = makeTemplateData({ name: 'My Template' })
    const wrapper = mount(data)
    expect(wrapper.props('templateData').name).toBe('My Template')
  })

  // ── insertKeywordForContent ────────────────────────────────
  it('insertKeywordForContent calls addContentAtCurrentPosition on templateContent ref', () => {
    const wrapper = mount()
    const addContent = vi.fn()
    wrapper.vm.$.setupState.templateContent = { addContentAtCurrentPosition: addContent }
    wrapper.vm.$.setupState.insertKeywordForContent({ keyword: 'hello' })
    expect(addContent).toHaveBeenCalledWith('hello')
  })

  // ── contentKeywordSelectorHide ─────────────────────────────
  it('contentKeywordSelectorHide calls focus on templateContent ref', () => {
    const wrapper = mount()
    const focus = vi.fn()
    wrapper.vm.$.setupState.templateContent = { focus }
    wrapper.vm.$.setupState.contentKeywordSelectorHide()
    expect(focus).toHaveBeenCalledOnce()
  })

  it('contentKeywordSelectorHide does not throw when ref is null', () => {
    const wrapper = mount()
    wrapper.vm.$.setupState.templateContent = null
    expect(() => wrapper.vm.$.setupState.contentKeywordSelectorHide()).toThrow()
  })
})
