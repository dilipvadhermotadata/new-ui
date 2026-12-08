import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../folder-picker.vue', () => ({
  default: { name: 'FolderPicker', template: '<div class="folder-picker-stub" />' },
}))
vi.mock('@utils/status', () => ({
  DraftPublishedStatusOptions: () => [{ key: 'draft', text: 'Draft' }],
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/knowledge') }),
}))

import KnowledgeForm from '../knowledge-form.vue'

const formSubmit = vi.fn()

// Global stubs render only the default slot and expose nothing, which hides the
// header's Save button and the formRef.submit() it calls.
const stubs = {
  FlotoPageHeader: {
    name: 'FlotoPageHeader',
    template: '<div class="stub-FlotoPageHeader"><slot name="after-title" /></div>',
  },
  MButton: { name: 'MButton', template: '<button class="stub-MButton"><slot /></button>' },
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    setup() {
      return { submit: formSubmit }
    },
    template: '<div class="stub-FlotoForm"><slot /></div>',
  },
}

const mountForm = (props = {}) => mount(KnowledgeForm, { props, global: { stubs } })

describe('KnowledgeForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders with empty defaults', () => {
    const wrapper = mountForm()
    expect(wrapper.exists()).toBe(true)
  })

  it('clones defaultValue into local kb state on mount', () => {
    const wrapper = mountForm({ defaultValue: { id: 5, subject: 'Hello' } })
    expect(wrapper.vm.kb).toEqual({ id: 5, subject: 'Hello' })
    expect(wrapper.vm.kb).not.toBe(wrapper.vm.$props.defaultValue)
  })

  it('handleSubmit emits "submit" with the current kb', () => {
    const wrapper = mountForm({ defaultValue: { id: 1, subject: 'X' } })
    wrapper.vm.handleSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0][0]).toEqual({ id: 1, subject: 'X' })
  })

  it('updates kb when defaultValue prop changes', async () => {
    const wrapper = mountForm({ defaultValue: { subject: 'A' } })
    await wrapper.setProps({ defaultValue: { subject: 'B' } })
    expect(wrapper.vm.kb.subject).toBe('B')
  })

  it('backLink resolves to the knowledge module root', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.backLink).toBe('/knowledge')
  })

  it('exposes statusOptions from DraftPublishedStatusOptions', () => {
    const wrapper = mountForm()
    expect(wrapper.vm.statusOptions).toEqual([{ key: 'draft', text: 'Draft' }])
  })

  it('forwards processing to the save button as loading', () => {
    const wrapper = mountForm({ processing: true })
    expect(wrapper.find('#save-as-draft-update-draft-btn').attributes('loading')).toBe('true')
  })

  describe('layout (long content must scroll)', () => {
    it('renders the form inside the scroll view', () => {
      const wrapper = mountForm()
      expect(wrapper.find('.stub-FlotoScrollView .stub-FlotoForm').exists()).toBe(true)
    })

    it('keeps the page header outside the form so it stays pinned', () => {
      const wrapper = mountForm()
      expect(wrapper.find('.stub-FlotoPageHeader').exists()).toBe(true)
      expect(wrapper.find('.stub-FlotoForm .stub-FlotoPageHeader').exists()).toBe(false)
    })

    it('leaves FlotoFixedView at its default height limit (no no-height override)', () => {
      const wrapper = mountForm()
      expect(wrapper.findComponent({ name: 'FlotoFixedView' }).attributes()).not.toHaveProperty(
        'no-height'
      )
    })
  })

  describe('save button', () => {
    it('submits through FlotoForm so validation runs before emitting', async () => {
      const wrapper = mountForm({ defaultValue: { subject: 'X' } })
      await wrapper.find('#save-as-draft-update-draft-btn').trigger('click')
      expect(formSubmit).toHaveBeenCalledTimes(1)
      expect(wrapper.emitted('submit')).toBeUndefined()
    })

    it('emits submit with kb once FlotoForm reports a valid submit', () => {
      const wrapper = mountForm({ defaultValue: { id: 2, subject: 'Y' } })
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.emitted('submit')[0][0]).toEqual({ id: 2, subject: 'Y' })
    })

    it.each([
      ['a new article', {}, 'save_as_draft'],
      ['an existing draft', { id: 1, status: 'draft' }, 'update_draft'],
      ['an existing published article', { id: 1, status: 'published' }, 'save_as_draft'],
    ])('labels the button for %s', (_, defaultValue, label) => {
      const wrapper = mountForm({ defaultValue })
      expect(wrapper.find('#save-as-draft-update-draft-btn').text()).toBe(label)
    })
  })
})
