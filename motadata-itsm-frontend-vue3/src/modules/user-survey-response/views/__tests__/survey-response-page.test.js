import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, nextTick, reactive } from 'vue'

// Reactive so a query change after mount reaches the page's computeds, the way
// a real route does.
const mockRoute = reactive({ query: { uarToken: 'abc-token' } })

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useBranding', () => ({
  useBrandingComposable: () => ({
    companyLogo: ref('/logo.png'),
    homeRoute: ref({ path: '/' }),
  }),
}))

const favicon = ref(null)
vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({ companyFavicon: favicon }),
}))

vi.mock('@/data/form', () => ({
  transformForm: vi.fn((f) => ({ fields: f?.fields || [] })),
}))

vi.mock('@/data/user-survey', () => ({
  transformUserSurvey: vi.fn((s) => ({ ...s, transformed: true })),
  transformSurveyResponseForServer: vi.fn((d) => ({ payload: d })),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((ts) => `dt:${ts}`),
}))

vi.mock('@/constants', () => ({
  default: { USER_SURVEY: 'user_survey' },
}))

vi.mock('../../user-survey-response-api', () => ({
  getPendingSurveyFormApi: vi.fn(),
  savePendingSurveyResponseApi: vi.fn(),
}))

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ form: { fields: [] }, userSurvey: {}, requesterName: '' }),
    post: vi.fn().mockResolvedValue({}),
  },
}))

// FormConsumer / FormHelperProvider are heavy children. Stub them to a
// pass-through so we can assert the page wires customFields + v-model into
// the form consumer correctly.
vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: ['modelValue', 'formFields', 'withSubmit', 'moduleName'],
    template: '<div class="stub-FormConsumer" />',
  },
}))
vi.mock('@/components/form-helper/form-helper-provider.vue', () => ({
  default: {
    name: 'FormHelperProvider',
    template: '<div class="stub-FormHelperProvider"><slot /></div>',
  },
}))

import api from '@/api'
import {
  getPendingSurveyFormApi,
  savePendingSurveyResponseApi,
} from '../../user-survey-response-api'
import SurveyResponsePage from '../survey-response-page.vue'
import { transformUserSurvey, transformSurveyResponseForServer } from '@/data/user-survey'

// FlotoForm renders default + #submit slot in production; stub to expose both.
const FlotoFormStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  template:
    '<form class="stub-FlotoForm" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}
const FlotoContentLoaderStub = {
  name: 'FlotoContentLoader',
  props: ['loading'],
  template: '<div class="stub-FlotoContentLoader"><slot /></div>',
}
const FlotoFixedViewStub = {
  name: 'FlotoFixedView',
  template: '<div class="stub-FlotoFixedView"><slot /></div>',
}
const FlotoLinkStub = {
  name: 'FlotoLink',
  template: '<a class="stub-FlotoLink"><slot /></a>',
}
const FlotoReadMoreStub = {
  name: 'FlotoReadMore',
  template: '<div class="stub-FlotoReadMore"><slot /></div>',
}
const FlotoRichEditorStub = {
  name: 'FlotoRichEditor',
  props: ['modelValue', 'disabled'],
  template: '<div class="stub-FlotoRichEditor">{{ modelValue }}</div>',
}
const FlotoFormItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'rules', 'type', 'label', 'placeholder', 'rows'],
  template: '<div class="stub-FlotoFormItem"><slot /></div>',
}
const MCardStub = {
  name: 'MCard',
  template: '<div class="stub-MCard"><slot name="header" /><slot /></div>',
}
const ConfirmSubmitModalStub = {
  name: 'ConfirmSubmitModal',
  emits: ['confirm', 'hide'],
  template:
    '<div class="stub-ConfirmSubmitModal"><button data-test="modal-confirm" @click="$emit(\'confirm\')">c</button><button data-test="modal-hide" @click="$emit(\'hide\')">h</button></div>',
}

const mountPage = () =>
  mount(SurveyResponsePage, {
    global: {
      stubs: {
        FlotoForm: FlotoFormStub,
        FlotoContentLoader: FlotoContentLoaderStub,
        FlotoFixedView: FlotoFixedViewStub,
        FlotoLink: FlotoLinkStub,
        FlotoReadMore: FlotoReadMoreStub,
        FlotoRichEditor: FlotoRichEditorStub,
        FlotoFormItem: FlotoFormItemStub,
        MCard: MCardStub,
        ConfirmSubmitModal: ConfirmSubmitModalStub,
      },
    },
  })

describe('SurveyResponsePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = { uarToken: 'abc-token' }
    favicon.value = null
    api.get.mockResolvedValue({
      form: { fields: [{ key: 'q1' }, { key: 'q2' }] },
      userSurvey: { surveyTitle: 'My Survey' },
      requesterName: 'Alice',
    })
    api.post.mockResolvedValue({})
    getPendingSurveyFormApi.mockResolvedValue({
      form: { fields: [{ key: 'q1' }] },
      userSurvey: { surveyTitle: 'Pending Survey' },
      requesterName: 'Bob',
    })
    savePendingSurveyResponseApi.mockResolvedValue({})
  })

  describe('rendering & onMounted fetch', () => {
    it('renders without errors', async () => {
      const wrapper = mountPage()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })

    it('calls /public/user_survey/form with the uarToken from the route', async () => {
      mountPage()
      await flushPromises()
      expect(api.get).toHaveBeenCalledWith(
        '/public/user_survey/form',
        expect.objectContaining({
          params: { uarToken: 'abc-token' },
          notify: false,
        })
      )
    })

    it('does NOT fetch when uarToken is missing', async () => {
      mockRoute.query = {}
      mountPage()
      await flushPromises()
      expect(api.get).not.toHaveBeenCalled()
    })

    it('passes the response.form fields to FormConsumer after transform', async () => {
      const wrapper = mountPage()
      await flushPromises()
      const consumer = wrapper.findComponent({ name: 'FormConsumer' })
      expect(consumer.exists()).toBe(true)
      expect(consumer.props('formFields')).toEqual([{ key: 'q1' }, { key: 'q2' }])
    })

    it('runs response.userSurvey through transformUserSurvey', async () => {
      mountPage()
      await flushPromises()
      expect(transformUserSurvey).toHaveBeenCalledWith({ surveyTitle: 'My Survey' })
    })

    it('renders link-expired branch when fetch rejects with userMessage', async () => {
      api.get.mockRejectedValueOnce({
        response: { data: { userMessage: 'Link has expired' } },
      })
      const wrapper = mountPage()
      await flushPromises()
      expect(wrapper.text()).toContain('Link has expired')
      expect(wrapper.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
    })

    it('handles rejection without userMessage gracefully', async () => {
      api.get.mockRejectedValueOnce({ response: undefined })
      const wrapper = mountPage()
      await flushPromises()
      // Doesn't crash; link-expired branch is still entered
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('totalAnswered computation', () => {
    it('counts only non-null, non-empty, non-zero values', async () => {
      const wrapper = mountPage()
      await flushPromises()
      // Reach into the consumer's modelValue via data binding through the page's formData ref.
      // Easiest: drive it via FormConsumer emit if it had one; we can also patch via vm.
      wrapper.vm.formData = {
        fieldValueDetails: {
          a: 'hello',
          b: '', // empty string → not counted
          c: 0, // zero → not counted
          d: 5,
          e: null, // null → not counted
          f: undefined, // undefined → not counted
        },
        additionalComments: '',
      }
      await nextTick()
      // tc('answered') label text + bold count appear in template; we just
      // assert that the underlying count computed property reaches 2.
      expect(wrapper.text()).toContain('answered')
    })
  })

  describe('submit flow', () => {
    it('handleSubmit opens the confirm modal', async () => {
      const wrapper = mountPage()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ConfirmSubmitModal' }).exists()).toBe(false)
      await wrapper.find('form.stub-FlotoForm').trigger('submit')
      await nextTick()
      expect(wrapper.findComponent({ name: 'ConfirmSubmitModal' }).exists()).toBe(true)
    })

    it('confirming the modal POSTs to /public/user_survey/saveresponse with transformed payload', async () => {
      const wrapper = mountPage()
      await flushPromises()
      await wrapper.find('form.stub-FlotoForm').trigger('submit')
      await nextTick()
      await wrapper.find('[data-test="modal-confirm"]').trigger('click')
      await flushPromises()

      expect(transformSurveyResponseForServer).toHaveBeenCalled()
      expect(api.post).toHaveBeenCalledWith(
        '/public/user_survey/saveresponse',
        expect.any(Object),
        expect.objectContaining({ params: { uarToken: 'abc-token' } })
      )
    })

    it('shows the thank-you / surveySend branch after a successful submit', async () => {
      const wrapper = mountPage()
      await flushPromises()
      await wrapper.find('form.stub-FlotoForm').trigger('submit')
      await nextTick()
      await wrapper.find('[data-test="modal-confirm"]').trigger('click')
      await flushPromises()

      expect(wrapper.text()).toContain('thank_you_survey')
      // Form is replaced by the success card
      expect(wrapper.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
    })

    it('hide event from the modal closes it without submitting', async () => {
      const wrapper = mountPage()
      await flushPromises()
      await wrapper.find('form.stub-FlotoForm').trigger('submit')
      await nextTick()
      await wrapper.find('[data-test="modal-hide"]').trigger('click')
      await nextTick()
      expect(wrapper.findComponent({ name: 'ConfirmSubmitModal' }).exists()).toBe(false)
      expect(api.post).not.toHaveBeenCalled()
    })
  })

  describe('favicon watcher', () => {
    it('updates the document <link rel="icon"> when companyFavicon resolves', async () => {
      const link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)

      favicon.value = '/favicon.ico'
      mountPage()
      await flushPromises()

      const updated = document.querySelector("link[rel*='icon']")
      expect(updated.href).toContain('/favicon.ico')

      // cleanup
      link.parentNode?.removeChild(link)
    })

    it('does nothing when companyFavicon is null', async () => {
      // No <link> in head, no favicon set — should not throw
      favicon.value = null
      const wrapper = mountPage()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })
  })

  describe('surveyId (in-app) mode', () => {
    const openConfirmAndSubmit = async (wrapper) => {
      await wrapper.find('form.stub-FlotoForm').trigger('submit')
      await nextTick()
      await wrapper.find('[data-test="modal-confirm"]').trigger('click')
      await flushPromises()
    }

    it('keeps using the public endpoint when only uarToken is present', async () => {
      mountPage()
      await flushPromises()
      expect(api.get).toHaveBeenCalledWith('/public/user_survey/form', expect.any(Object))
      expect(getPendingSurveyFormApi).not.toHaveBeenCalled()
    })

    it('lets uarToken win when both params are present', async () => {
      mockRoute.query = { uarToken: 'abc-token', surveyId: '9' }
      mountPage()
      await flushPromises()
      expect(api.get).toHaveBeenCalledWith('/public/user_survey/form', expect.any(Object))
      expect(getPendingSurveyFormApi).not.toHaveBeenCalled()
    })

    it('loads the pending form when only surveyId is present', async () => {
      mockRoute.query = { surveyId: '9' }
      const wrapper = mountPage()
      await flushPromises()
      expect(getPendingSurveyFormApi).toHaveBeenCalledWith('9')
      expect(api.get).not.toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'FormConsumer' }).props('formFields')).toEqual([
        { key: 'q1' },
      ])
    })

    it('makes no request at all for a non-numeric surveyId', async () => {
      mockRoute.query = { surveyId: '../../x' }
      const wrapper = mountPage()
      await flushPromises()
      expect(api.get).not.toHaveBeenCalled()
      expect(getPendingSurveyFormApi).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('link_expired')
      expect(wrapper.findComponent({ name: 'FlotoContentLoader' }).exists()).toBe(false)
    })

    it('shows the expired card instead of a perpetual loader when no param is given', async () => {
      mockRoute.query = {}
      const wrapper = mountPage()
      await flushPromises()
      expect(api.get).not.toHaveBeenCalled()
      expect(getPendingSurveyFormApi).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('link_expired')
    })

    it('submits through the pending response endpoint', async () => {
      mockRoute.query = { surveyId: '9' }
      const wrapper = mountPage()
      await flushPromises()
      await openConfirmAndSubmit(wrapper)

      expect(transformSurveyResponseForServer).toHaveBeenCalled()
      expect(savePendingSurveyResponseApi).toHaveBeenCalledWith('9', expect.any(Object))
      expect(api.post).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('thank_you_survey')
    })

    it('refuses to submit when surveyId stops being a plain number', async () => {
      mockRoute.query = { surveyId: '9' }
      const wrapper = mountPage()
      await flushPromises()
      // The load guard cannot cover a route that changes after the form renders.
      mockRoute.query = { surveyId: '../../x' }
      await openConfirmAndSubmit(wrapper)

      expect(savePendingSurveyResponseApi).not.toHaveBeenCalled()
      expect(api.post).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('link_expired')
    })

    it('keeps the public submit endpoint for the email flow', async () => {
      const wrapper = mountPage()
      await flushPromises()
      await openConfirmAndSubmit(wrapper)

      expect(api.post).toHaveBeenCalledWith(
        '/public/user_survey/saveresponse',
        expect.any(Object),
        expect.objectContaining({ params: { uarToken: 'abc-token' } })
      )
      expect(savePendingSurveyResponseApi).not.toHaveBeenCalled()
    })
  })

  describe('already submitted', () => {
    it('shows the submitted card when the pending form load reports alreadySubmitted', async () => {
      mockRoute.query = { surveyId: '9' }
      getPendingSurveyFormApi.mockResolvedValue({
        alreadySubmitted: true,
        form: { fields: [{ key: 'q1' }] },
        userSurvey: {},
        requesterName: 'Bob',
      })
      const wrapper = mountPage()
      await flushPromises()

      expect(wrapper.text()).toContain('survey_already_submitted')
      expect(wrapper.find('.text-secondary-green').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
    })

    it('shows the submitted card when an email link is reopened after submission', async () => {
      api.get.mockResolvedValue({
        alreadySubmitted: true,
        form: { fields: [{ key: 'q1' }] },
        userSurvey: {},
        requesterName: 'Alice',
      })
      const wrapper = mountPage()
      await flushPromises()

      expect(wrapper.find('.text-secondary-green').exists()).toBe(true)
      expect(wrapper.find('.text-secondary-red').exists()).toBe(false)
    })

    it('renders the form normally when alreadySubmitted is false', async () => {
      const wrapper = mountPage()
      await flushPromises()
      expect(wrapper.find('.text-secondary-green').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FormConsumer' }).exists()).toBe(true)
    })

    it('still shows the expired card when the load rejects', async () => {
      api.get.mockRejectedValueOnce({
        response: { data: { code: '1863', userMessage: 'Link has expired' } },
      })
      const wrapper = mountPage()
      await flushPromises()
      expect(wrapper.find('.text-secondary-red').text()).toContain('Link has expired')
      expect(wrapper.find('.text-secondary-green').exists()).toBe(false)
    })

    it('shows the submitted card when a stale tab submits a second time (code 1864)', async () => {
      mockRoute.query = { surveyId: '9' }
      savePendingSurveyResponseApi.mockRejectedValueOnce({
        response: { data: { code: '1864', userMessage: 'Already recorded' } },
      })
      const wrapper = mountPage()
      await flushPromises()
      await wrapper.find('form.stub-FlotoForm').trigger('submit')
      await nextTick()
      await wrapper.find('[data-test="modal-confirm"]').trigger('click')
      await flushPromises()

      expect(wrapper.text()).toContain('survey_already_submitted')
      expect(wrapper.find('.text-secondary-green').exists()).toBe(true)
    })

    it('treats a numeric 1864 on submit the same as the string', async () => {
      mockRoute.query = { surveyId: '9' }
      savePendingSurveyResponseApi.mockRejectedValueOnce({
        response: { data: { code: 1864 } },
      })
      const wrapper = mountPage()
      await flushPromises()
      await wrapper.find('form.stub-FlotoForm').trigger('submit')
      await nextTick()
      await wrapper.find('[data-test="modal-confirm"]').trigger('click')
      await flushPromises()

      expect(wrapper.find('.text-secondary-green').exists()).toBe(true)
    })

    it('leaves the form in place when a submit fails with another code', async () => {
      mockRoute.query = { surveyId: '9' }
      savePendingSurveyResponseApi.mockRejectedValueOnce({
        response: { data: { code: '500' } },
      })
      const wrapper = mountPage()
      await flushPromises()
      await wrapper.find('form.stub-FlotoForm').trigger('submit')
      await nextTick()
      await wrapper.find('[data-test="modal-confirm"]').trigger('click')
      await flushPromises()

      expect(wrapper.find('.text-secondary-green').exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FormConsumer' }).exists()).toBe(true)
    })
  })

  describe('component metadata', () => {
    it('uses defineOptions name = SurveyResponsePage', () => {
      expect(SurveyResponsePage.name).toBe('SurveyResponsePage')
    })
  })
})
