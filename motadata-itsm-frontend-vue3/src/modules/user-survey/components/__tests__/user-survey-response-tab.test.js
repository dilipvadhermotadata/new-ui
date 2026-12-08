import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const accessTokenRef = ref('tok-1')
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken: accessTokenRef }),
}))

vi.mock('@/modules/user-survey/components/question-widget-view.vue', () => ({
  default: {
    name: 'QuestionWidgetView',
    props: ['filters', 'dashlet', 'disabled'],
    template: '<div class="stub-QuestionWidgetView" />',
  },
}))

vi.mock('@/modules/user-survey/components/download-button.vue', () => ({
  default: {
    name: 'DownloadButton',
    props: ['buttonText', 'resourceId', 'resource', 'moduleName'],
    template: '<div class="stub-DownloadButton"><slot name="trigger" /></div>',
  },
}))

vi.mock('@/modules/user-survey/components/additional-comments-list.vue', () => ({
  default: {
    name: 'AdditionalCommentsList',
    props: ['resourceId'],
    template: '<div class="stub-AdditionalCommentsList" />',
  },
}))

const getUserSurveyResponseApi = vi.fn()
vi.mock('@/modules/user-survey/user-survey-api', () => ({
  getUserSurveyResponseApi: (...args) => getUserSurveyResponseApi(...args),
}))

import UserSurveyResponseTab from '../user-survey-response-tab.vue'

const FlotoContentLoaderStub = {
  name: 'FlotoContentLoader',
  props: ['loading'],
  template: '<div class="stub-FlotoContentLoader" :data-loading="loading"><slot /></div>',
}

const FlotoDownloadLinkStub = {
  name: 'FlotoDownloadLink',
  props: ['fileName', 'url'],
  template:
    '<div class="stub-FlotoDownloadLink" :data-url="url"><slot name="trigger" :downloading="false" /></div>',
}

const FlotoLoadErrorStub = {
  name: 'FlotoLoadError',
  template: '<div class="stub-FlotoLoadError"><slot /></div>',
}

const baseProps = {
  resourceId: 7,
  resource: { name: 'survey-7' },
  moduleName: 'user_survey',
  allowComments: false,
}

const mountTab = (overrides = {}) =>
  mount(UserSurveyResponseTab, {
    props: { ...baseProps, ...overrides },
    global: {
      stubs: {
        FlotoContentLoader: FlotoContentLoaderStub,
        FlotoDownloadLink: FlotoDownloadLinkStub,
        FlotoLoadError: FlotoLoadErrorStub,
      },
    },
  })

describe('UserSurveyResponseTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getUserSurveyResponseApi.mockReset()
  })

  it('shows the loader while waiting for the response', () => {
    getUserSurveyResponseApi.mockReturnValue(new Promise(() => {})) // never resolves
    const wrapper = mountTab()
    expect(wrapper.find('.stub-FlotoContentLoader').attributes('data-loading')).toBe('true')
  })

  it('fetches survey responses via getUserSurveyResponseApi(resourceId) on mount', () => {
    getUserSurveyResponseApi.mockResolvedValueOnce([])
    mountTab()
    expect(getUserSurveyResponseApi).toHaveBeenCalledWith(7)
  })

  it('renders one QuestionWidgetView per dashboard item once loaded', async () => {
    getUserSurveyResponseApi.mockResolvedValueOnce([{ id: 'd1' }, { id: 'd2' }, { id: 'd3' }])
    const wrapper = mountTab()
    await flushPromises()
    expect(wrapper.findAllComponents({ name: 'QuestionWidgetView' })).toHaveLength(3)
  })

  it('shows DownloadButton and download link when dashboard has items', async () => {
    getUserSurveyResponseApi.mockResolvedValueOnce([{ id: 'd1' }])
    const wrapper = mountTab()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'DownloadButton' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).props('url')).toBe(
      '/analytics/download/print/user_survey/7'
    )
  })

  it('hides AdditionalCommentsList when allowComments is false', async () => {
    getUserSurveyResponseApi.mockResolvedValueOnce([])
    const wrapper = mountTab({ allowComments: false })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'AdditionalCommentsList' }).exists()).toBe(false)
  })

  it('shows AdditionalCommentsList when allowComments is true', async () => {
    getUserSurveyResponseApi.mockResolvedValueOnce([])
    const wrapper = mountTab({ allowComments: true })
    await flushPromises()
    expect(wrapper.findComponent({ name: 'AdditionalCommentsList' }).exists()).toBe(true)
  })

  it('renders FlotoLoadError on rejection', async () => {
    getUserSurveyResponseApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountTab()
    await flushPromises()
    expect(wrapper.find('.stub-FlotoLoadError').exists()).toBe(true)
  })

  it('declares resourceId, resource, moduleName as required', () => {
    expect(UserSurveyResponseTab.props.resourceId.required).toBe(true)
    expect(UserSurveyResponseTab.props.resource.required).toBe(true)
    expect(UserSurveyResponseTab.props.moduleName.required).toBe(true)
    expect(UserSurveyResponseTab.props.allowComments.default).toBe(false)
  })
})

// The nested MTooltip inside the download link's #trigger slot is dropped by the
// global stub, so the download affordance never renders.
describe('UserSurveyResponseTab — download affordance and reload', () => {
  const stubs = {
    FlotoContentLoader: FlotoContentLoaderStub,
    FlotoDownloadLink: FlotoDownloadLinkStub,
    FlotoLoadError: FlotoLoadErrorStub,
    MTooltip: { name: 'MTooltip', template: '<span><slot name="trigger" /><slot /></span>' },
    MButton: { name: 'MButton', template: '<button><slot /></button>' },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
    DownloadButton: {
      name: 'DownloadButton',
      props: {
        buttonText: { type: String, default: undefined },
        resourceId: { default: undefined },
        resource: { type: Object, default: undefined },
        moduleName: { type: String, default: undefined },
      },
      template: '<div class="download-button"><slot name="trigger" /></div>',
    },
  }

  const mountWithTooltip = async (overrides = {}) => {
    const wrapper = mount(UserSurveyResponseTab, {
      props: { ...baseProps, ...overrides },
      global: { stubs },
    })
    await flushPromises()
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    getUserSurveyResponseApi.mockReset()
  })

  it('renders a download icon with its tooltip label once the dashboard has widgets', async () => {
    getUserSurveyResponseApi.mockResolvedValueOnce([{ id: 'd1' }])
    const wrapper = await mountWithTooltip()
    expect(wrapper.find('[data-name="download"]').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MTooltip' }).text()).toContain('download')
  })
})

describe('UserSurveyResponseTab — reload after failure', () => {
  const stubs = {
    FlotoContentLoader: FlotoContentLoaderStub,
    FlotoDownloadLink: FlotoDownloadLinkStub,
    FlotoLoadError: FlotoLoadErrorStub,
    MButton: { name: 'MButton', template: '<button class="reload-btn"><slot /></button>' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
    getUserSurveyResponseApi.mockReset()
  })

  it('offers a reload button when the dashboard fails to load', async () => {
    getUserSurveyResponseApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mount(UserSurveyResponseTab, {
      props: baseProps,
      global: { stubs },
    })
    await flushPromises()
    const btn = wrapper.find('.reload-btn')
    expect(btn.exists()).toBe(true)
    expect(btn.text()).toBe('reload')
  })

  // KNOWN DEFECT: the reload button calls `getDashboard(1)`, but this component only
  // defines `getResponseData` — there is no `getDashboard` binding, so the click is a
  // no-op and the dashboard never reloads. Reported alongside these tests; asserted
  // here as current behaviour, not desired.
  it('does not actually refetch when reload is clicked', async () => {
    getUserSurveyResponseApi.mockRejectedValueOnce(new Error('boom'))
    const handlerErrors = []
    const wrapper = mount(UserSurveyResponseTab, {
      props: baseProps,
      // the click handler throws (see the defect note above); swallow it here so the
      // broken binding does not surface as an unhandled error for the whole run
      global: { stubs, config: { errorHandler: (err) => handlerErrors.push(err) } },
    })
    await flushPromises()
    getUserSurveyResponseApi.mockClear().mockResolvedValueOnce([{ id: 'd1' }])
    await wrapper.find('.reload-btn').trigger('click')
    await flushPromises()
    expect(getUserSurveyResponseApi).not.toHaveBeenCalled()
    expect(handlerErrors).toHaveLength(1)
    expect(handlerErrors[0]).toBeInstanceOf(TypeError)
    expect(String(handlerErrors[0])).toContain('getDashboard is not a function')
  })
})
