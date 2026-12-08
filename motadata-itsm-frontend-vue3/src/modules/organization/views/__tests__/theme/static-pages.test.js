import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const h = vi.hoisted(() => ({
  errorNotification: vi.fn(),
  updateBranding: vi.fn(),
  fetchBranding: vi.fn(),
  validate: vi.fn(),
  getFormPreview: vi.fn(),
  cheerioLoad: vi.fn(),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: (...a) => h.errorNotification(...a) }),
}))
vi.mock('lodash/sortBy', () => ({ default: (arr) => arr }))
vi.mock('splitpanes', () => ({
  Splitpanes: { template: '<div><slot /></div>', name: 'Splitpanes' },
  Pane: { template: '<div><slot /></div>', name: 'Pane' },
}))
vi.mock('@components/code-editor.vue', () => ({
  default: { template: '<div />', name: 'CodeEditor' },
}))
vi.mock('@src/js/static-page-script', () => ({
  getFormPreview: (...a) => h.getFormPreview(...a),
  formValidationMap: { login_page: (...a) => h.validate(...a) },
}))
vi.mock('cheerio', () => ({
  load: (...a) => h.cheerioLoad(...a),
}))
vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: {
      pagesCustomization: [
        { pageType: 'login_page', enabled: true, pageContent: '<html></html>' },
        { pageType: 'terms_page', enabled: false, pageContent: '' },
      ],
    },
  }),
  useBrandingMethods: () => ({
    updateBranding: (...a) => h.updateBranding(...a),
    fetchBranding: (...a) => h.fetchBranding(...a),
  }),
}))

import StaticPages from '../../theme/static-pages.vue'

function mount(props = {}) {
  return shallowMount(StaticPages, { props })
}

describe('StaticPages component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    h.updateBranding.mockResolvedValue({})
    h.validate.mockReturnValue(null)
    h.cheerioLoad.mockReturnValue('$')
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('pageNameOptions maps pagesCustomization to options', () => {
    const wrapper = mount()
    const keys = wrapper.vm.pageNameOptions.map((o) => o.key)
    expect(keys).toContain('login_page')
    expect(keys).toContain('terms_page')
  })

  it('handlePageTypeChange sets showConfirmChangePage', () => {
    const wrapper = mount()
    wrapper.vm.handlePageTypeChange('login_page')
    expect(wrapper.vm.showConfirmChangePage).toBe('login_page')
  })

  it('cancelChangePage clears showConfirmChangePage and pendingChanges', () => {
    const wrapper = mount()
    wrapper.vm.showConfirmChangePage = 'login_page'
    wrapper.vm.pendingChanges = { pageContent: '' }
    wrapper.vm.cancelChangePage()
    expect(wrapper.vm.showConfirmChangePage).toBeNull()
    expect(wrapper.vm.pendingChanges).toBeNull()
  })

  it('changePage assigns pendingChanges when set', () => {
    const wrapper = mount()
    const pending = { pageType: 'login_page', pageContent: '<form></form>', enabled: true }
    wrapper.vm.pendingChanges = pending
    wrapper.vm.showConfirmChangePage = 'login_page'
    wrapper.vm.changePage()
    expect(wrapper.vm.formData.pageContent).toBe('<form></form>')
  })

  it('handleRestToDefault sets pendingChanges with empty pageContent', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, { pageType: 'login_page', pageContent: '<html>' })
    wrapper.vm.handleRestToDefault()
    expect(wrapper.vm.pendingChanges.pageContent).toBe('')
    expect(wrapper.vm.pendingChanges.enabled).toBe(false)
  })

  describe('rendered form and persistence', () => {
    const slotStubs = {
      FlotoForm: {
        name: 'FlotoForm',
        template: '<form><slot /><slot name="submit" :submit="() => $emit(\'submit\')" /></form>',
      },
      FlotoConfirmModal: {
        name: 'FlotoConfirmModal',
        props: ['open'],
        template: '<div><slot name="icon" /><slot name="message" /></div>',
      },
    }
    const mountFull = (props = {}) =>
      shallowMount(StaticPages, { props, global: { stubs: slotStubs } })
    const selectLogin = async (wrapper) => {
      wrapper.vm.handlePageTypeChange('login_page')
      wrapper.vm.changePage()
      await wrapper.vm.$nextTick()
    }

    it('selecting a page asks for confirmation and confirming loads its content', async () => {
      const wrapper = mountFull()
      wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'login_page')
      await wrapper.vm.$nextTick()
      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      expect(modal.props('open')).toBe(true)
      expect(wrapper.text()).toContain('confirm_reset_form')
      modal.vm.$emit('confirm')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.formData).toMatchObject({ pageType: 'login_page', enabled: true })
      expect(wrapper.vm.renderCount).toBe(2)
      expect(modal.props('open')).toBe(false)
    })

    it('cancel on the modal discards the pending selection', async () => {
      const wrapper = mountFull()
      wrapper.vm.handlePageTypeChange('login_page')
      wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.showConfirmChangePage).toBeNull()
    })

    it('switch, editor and picker form item v-models update formData', async () => {
      const wrapper = mountFull()
      await selectLogin(wrapper)
      wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
      expect(wrapper.vm.formData.enabled).toBe(false)
      wrapper.findComponent({ name: 'CodeEditor' }).vm.$emit('update:modelValue', '<b>x</b>')
      expect(wrapper.vm.formData.pageContent).toBe('<b>x</b>')
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('id') === 'page-names-picker')
        .vm.$emit('update:modelValue', 'terms_page')
      expect(wrapper.vm.formData.pageType).toBe('terms_page')
    })

    it('the enabled switch is only offered once a page is chosen', () => {
      const wrapper = mountFull()
      expect(wrapper.findComponent({ name: 'MSwitch' }).exists()).toBe(false)
    })

    it('reset to default button queues an empty disabled page and asks to confirm', async () => {
      const wrapper = mountFull()
      await selectLogin(wrapper)
      const buttons = wrapper.findAll('.stub-MButton')
      await buttons.find((b) => b.text() === 'reset_to_default').trigger('click')
      expect(wrapper.vm.pendingChanges).toMatchObject({ pageContent: '', enabled: false })
      expect(wrapper.vm.showConfirmChangePage).toBe('login_page')
      wrapper.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.formData).toMatchObject({ pageContent: '', enabled: false })
    })

    it('without submit the list comes from modelValue and the buttons are hidden', async () => {
      const wrapper = mountFull({
        withSubmit: false,
        modelValue: [{ pageType: 'login_page', pageContent: 'v' }],
      })
      expect(wrapper.vm.pageNameOptions.map((o) => o.key)).toEqual(['login_page'])
      expect(wrapper.findAll('.stub-MButton')).toHaveLength(0)
      await selectLogin(wrapper)
      expect(wrapper.vm.formData.pageContent).toBe('v')
    })

    it('editing a page emits the full list with that page replaced', async () => {
      const wrapper = mountFull()
      await selectLogin(wrapper)
      wrapper.vm.formData.pageContent = 'new'
      await wrapper.vm.$nextTick()
      const list = wrapper.emitted('update:modelValue').at(-1)[0]
      expect(list.map((p) => p.pageType)).toEqual(['login_page', 'terms_page'])
      expect(list[0].pageContent).toBe('new')
    })

    it('assigning to pagesCustomization leaves the source list untouched', () => {
      const wrapper = mountFull()
      wrapper.vm.pagesCustomization = [{ pageType: 'x' }]
      expect(wrapper.vm.pagesCustomization.map((p) => p.pageType)).toEqual([
        'login_page',
        'terms_page',
      ])
    })

    it('submit saves the updated page list and refreshes branding', async () => {
      const wrapper = mountFull()
      await selectLogin(wrapper)
      wrapper.vm.formData.pageContent = '<p>ok</p>'
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.vm.processing).toBe(true)
      await new Promise((r) => setTimeout(r, 0))
      const { payload, msg } = h.updateBranding.mock.calls[0][0]
      expect(msg).toBe('theme')
      expect(payload.pagesCustomization[0]).toMatchObject({
        pageType: 'login_page',
        pageContent: '<p>ok</p>',
      })
      expect(payload.pagesCustomization[1].pageType).toBe('terms_page')
      expect(h.fetchBranding).toHaveBeenCalled()
      expect(wrapper.vm.processing).toBe(false)
    })

    it('submit via the update button works the same', async () => {
      const wrapper = mountFull()
      await selectLogin(wrapper)
      wrapper.vm.formData.pageContent = '<p>ok</p>'
      await wrapper
        .findAll('.stub-MButton')
        .find((b) => b.text() === 'update')
        .trigger('click')
      await new Promise((r) => setTimeout(r, 0))
      expect(h.updateBranding).toHaveBeenCalled()
    })

    it('a failed save stops processing without refreshing', async () => {
      h.updateBranding.mockRejectedValueOnce(new Error('x'))
      const wrapper = mountFull()
      await selectLogin(wrapper)
      wrapper.vm.formData.pageContent = '<p>ok</p>'
      wrapper.vm.handleSubmit()
      await new Promise((r) => setTimeout(r, 0))
      expect(h.fetchBranding).not.toHaveBeenCalled()
      expect(wrapper.vm.processing).toBe(false)
    })

    it('a validation error notifies and blocks the save', async () => {
      h.validate.mockReturnValueOnce('missing form')
      const wrapper = mountFull()
      await selectLogin(wrapper)
      wrapper.vm.formData.pageContent = '<p>bad</p>'
      wrapper.vm.handleSubmit()
      expect(h.errorNotification).toHaveBeenCalledWith({
        duration: 5,
        message: 'error',
        description: 'missing form',
      })
      expect(h.updateBranding).not.toHaveBeenCalled()
      expect(wrapper.vm.processing).toBe(false)
    })

    it('submitting an unknown page type does not save', async () => {
      const wrapper = mountFull()
      wrapper.vm.formData.pageType = 'unknown'
      wrapper.vm.handleSubmit()
      expect(h.updateBranding).not.toHaveBeenCalled()
    })

    it('empty content skips validation and still saves', async () => {
      const wrapper = mountFull()
      await selectLogin(wrapper)
      wrapper.vm.formData.pageContent = ''
      wrapper.vm.handleSubmit()
      await new Promise((r) => setTimeout(r, 0))
      expect(h.cheerioLoad).not.toHaveBeenCalled()
      expect(h.updateBranding).toHaveBeenCalled()
    })
  })
})
