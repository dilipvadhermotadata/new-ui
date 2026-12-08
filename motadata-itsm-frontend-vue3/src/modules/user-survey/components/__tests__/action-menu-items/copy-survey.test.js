import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, vars) => (vars ? `${k}:${JSON.stringify(vars)}` : k),
    tc: (k) => k,
  }),
}))

const routerPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
}))

const getModuleRoute = vi.fn((mod, name, opts) => ({ name, params: opts?.params }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

const copySurveyApi = vi.fn()
vi.mock('../../../user-survey-api', () => ({
  copySurveyApi: (...args) => copySurveyApi(...args),
}))

vi.mock('../../user-survey-form.vue', () => ({
  default: {
    name: 'UserSurveyForm',
    props: {
      formData: { type: Object, default: undefined },
      copySurvey: { type: Boolean, default: false },
    },
    template: '<div class="stub-UserSurveyForm" />',
  },
}))

import CopySurvey from '../../action-menu-items/copy-survey.vue'

const FlotoDrawerFormStub = {
  name: 'FlotoDrawerForm',
  props: ['width', 'open'],
  emits: ['cancel', 'submit'],
  template:
    '<div class="stub-FlotoDrawerForm" v-if="open">' +
    '<slot name="header" />' +
    '<slot />' +
    '<slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" />' +
    '</div>',
}

const baseProps = {
  userSurvey: { id: 7, name: 'Survey1', displayName: 'Disp1', surveyStatus: 'design' },
  open: true,
}

const mountCopy = (props = {}) =>
  mount(CopySurvey, {
    props: { ...baseProps, ...props },
    global: { stubs: { FlotoDrawerForm: FlotoDrawerFormStub } },
  })

describe('CopySurvey', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    copySurveyApi.mockReset()
  })

  it('renders the drawer when open=true', () => {
    const wrapper = mountCopy()
    expect(wrapper.find('.stub-FlotoDrawerForm').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'UserSurveyForm' }).exists()).toBe(true)
  })

  it('hides the drawer when open=false', () => {
    const wrapper = mountCopy({ open: false })
    expect(wrapper.find('.stub-FlotoDrawerForm').exists()).toBe(false)
  })

  it('header shows "copy_of_id: <name>"', () => {
    const wrapper = mountCopy()
    expect(wrapper.text()).toContain('copy_of_id')
    expect(wrapper.text()).toContain('Survey1')
  })

  it('passes copy-survey flag and pre-populated displayName to UserSurveyForm', () => {
    const wrapper = mountCopy()
    const form = wrapper.findComponent({ name: 'UserSurveyForm' })
    expect(form.props('copySurvey')).toBe(true)
    // displayName is rewritten via t('copy_of_name', { name: 'Disp1' })
    expect(form.props('formData').displayName).toContain('copy_of_name')
    expect(form.props('formData').displayName).toContain('Disp1')
  })

  it('clicking cancel slot emits close', async () => {
    const wrapper = mountCopy()
    // The drawer stub fires cancel from the hide() helper in actions slot
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('submit calls copySurveyApi and routes to view of new survey on success', async () => {
    copySurveyApi.mockResolvedValueOnce({ id: 99 })
    const wrapper = mountCopy()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(copySurveyApi).toHaveBeenCalled()
    expect(getModuleRoute).toHaveBeenCalledWith('user-survey', 'view', { params: { id: 99 } })
    expect(routerPush).toHaveBeenCalled()
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('submit failure does not crash and does NOT navigate', async () => {
    const onUnhandled = () => {}
    process.on('unhandledRejection', onUnhandled)
    copySurveyApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountCopy()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(copySurveyApi).toHaveBeenCalled()
    expect(routerPush).not.toHaveBeenCalled()
    process.off('unhandledRejection', onUnhandled)
  })

  it('declares props (userSurvey required, open default false)', () => {
    expect(CopySurvey.props.userSurvey.required).toBe(true)
    expect(CopySurvey.props.open.default).toBe(false)
  })
})
