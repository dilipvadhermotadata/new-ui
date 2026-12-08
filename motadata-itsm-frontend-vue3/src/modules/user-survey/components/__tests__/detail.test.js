/**
 * Test type: Component
 * Covers: modules/user-survey/components/detail.vue (orchestrator; the V2 shell is stubbed)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, vars) => (vars ? `${k}:${JSON.stringify(vars)}` : k),
    tc: (k) => k,
  }),
}))

const routerReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ replace: routerReplace }),
}))

const getModuleRoute = vi.fn((mod, name) => ({ name: `${mod}-${name}` }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

const technicianOptionsRef = ref([{ id: 11, email: 'a@b.com' }])
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({ technicianOptions: technicianOptionsRef }),
}))

const tenantPrefrences = ref({ minAudienceSize: { value: 5 } })
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ tenantPrefrences }),
}))

const { errorToast } = vi.hoisted(() => ({ errorToast: vi.fn() }))
vi.mock('@motadata/ui', () => ({ errorToast }))

vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: { name: 'ConversationContainerV2', template: '<div />' },
}))

const getApi = vi.fn()
const updateApi = vi.fn()
const deleteApi = vi.fn()
vi.mock('@/modules/user-survey/user-survey-api', () => ({
  getApi: (...args) => getApi(...args),
  updateApi: (...args) => updateApi(...args),
  deleteApi: (...args) => deleteApi(...args),
}))

vi.mock('@/modules/user-survey/components/action-menu.vue', () => ({
  default: {
    name: 'ActionMenu',
    props: ['userSurvey', 'moduleName', 'disabled', 'updateApi'],
    emits: ['archive', 'update', 'refresh'],
    template:
      '<div class="stub-ActionMenu">' +
      '<button data-test="archive" @click="$emit(\'archive\')">a</button>' +
      '<button data-test="refresh" @click="$emit(\'refresh\')">r</button>' +
      '</div>',
  },
}))

vi.mock('@/modules/user-survey/components/detail/detail-v2.vue', () => ({
  default: {
    name: 'UserSurveyDetailV2',
    props: [
      'resource',
      'moduleName',
      'disabled',
      'tabsDisabled',
      'updateApi',
      'allowedTabs',
      'activeTabKey',
      'tabComponent',
      'tabComponentProps',
      'tabRenderKey',
      'watcher',
    ],
    emits: ['update:activeTabKey', 'update:model-value', 'edit', 'refresh'],
    template:
      '<div class="stub-DetailV2">' +
      '<slot name="before-title" /><slot name="actions" />' +
      '<slot name="tabs" :get-affix-container="() => null" />' +
      '</div>',
  },
}))

vi.mock('@/modules/user-survey/components/user-survey-form-tab.vue', () => ({
  default: { name: 'UserSurveyFormTab', template: '<div />' },
}))
vi.mock('@/modules/user-survey/components/user-survey-response-tab.vue', () => ({
  default: { name: 'UserSurveyResponseTab', template: '<div />' },
}))
vi.mock('@/modules/user-survey/components/user-survey-form.vue', () => ({
  default: { name: 'UserSurveyForm', props: ['formData', 'allowedFields'], template: '<div />' },
}))
vi.mock('@/modules/user-survey/components/confirm-close-modal.vue', () => ({
  default: {
    name: 'ConfirmCloseModal',
    props: ['moduleName'],
    emits: ['confirm', 'hide'],
    template: '<div class="stub-ConfirmCloseModal"><slot name="message" /></div>',
  },
}))

import Detail from '../detail.vue'

const stubs = {
  FlotoContentLoader: {
    name: 'FlotoContentLoader',
    props: ['loading'],
    template: '<div class="stub-FlotoContentLoader" :data-loading="loading"><slot /></div>',
  },
  FlotoBackButton: { name: 'FlotoBackButton', props: ['to'], template: '<a />' },
  FlotoLoadError: { name: 'FlotoLoadError', template: '<div class="stub-FlotoLoadError" />' },
  FlotoDrawerForm: {
    name: 'FlotoDrawerForm',
    props: ['open'],
    emits: ['submit', 'cancel'],
    template:
      '<div class="stub-drawer"><slot name="header" /><slot /><slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" /></div>',
  },
  MButton: { template: '<button class="m-button"><slot /></button>' },
}

const baseSurvey = {
  id: 7,
  name: 'SUR-7',
  displayName: 'Display 7',
  surveyStatus: 'design',
  owner: 11,
  createdBy: 1,
  createdAt: 1700000000000,
  allowComments: true,
  totalAudience: 10,
}

const mountDetail = async (props = {}, slots = {}) => {
  const wrapper = mount(Detail, {
    props: { moduleName: 'user_survey', resourceId: 7, ...props },
    slots,
    global: { stubs },
  })
  await flushPromises()
  return wrapper
}
const shell = (w) => w.findComponent({ name: 'UserSurveyDetailV2' })
const state = (w) => w.vm.$.setupState
const tabIds = (w) =>
  shell(w)
    .props('allowedTabs')
    .map((t) => t.id)

describe('UserSurveyDetail — loading and shell wiring', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getApi.mockReset().mockResolvedValue({ ...baseSurvey })
    updateApi.mockReset().mockResolvedValue({ id: 7 })
    deleteApi.mockReset().mockResolvedValue({})
  })

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', async () => {
    const wrapper = await mountDetail()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toEqual({ description: true })
  })

  it('shows loading until the survey arrives', () => {
    getApi.mockReturnValue(new Promise(() => {}))
    const wrapper = mount(Detail, {
      props: { moduleName: 'user_survey', resourceId: 7 },
      global: { stubs },
    })
    expect(wrapper.find('.stub-FlotoContentLoader').attributes('data-loading')).toBe('true')
    expect(getApi).toHaveBeenCalledWith(7)
  })

  it('renders the V2 shell with the survey once loaded', async () => {
    const wrapper = await mountDetail()
    expect(shell(wrapper).props()).toMatchObject({
      moduleName: 'user_survey',
      disabled: false,
      tabsDisabled: false,
      activeTabKey: 'survey_form_tab',
      tabRenderKey: 1,
    })
    expect(shell(wrapper).props('resource').id).toBe(7)
  })

  it.each(['cancelled', 'closed'])('locks the shell on a %s survey but not its tabs', async (s) => {
    getApi.mockResolvedValueOnce({ ...baseSurvey, surveyStatus: s })
    const wrapper = await mountDetail()
    expect(shell(wrapper).props('disabled')).toBe(true)
    expect(shell(wrapper).props('tabsDisabled')).toBe(false)
  })

  it("passes the host's disabled to both the shell and its tabs", async () => {
    const wrapper = await mountDetail({ disabled: true })
    expect(shell(wrapper).props('disabled')).toBe(true)
    expect(shell(wrapper).props('tabsDisabled')).toBe(true)
  })

  it('defaults the notification tab to the assignee email', async () => {
    const wrapper = await mountDetail()
    expect(shell(wrapper).props('watcher')).toEqual({ emails: ['a@b.com'] })
  })

  it('has no default recipient for an unassigned survey', async () => {
    getApi.mockResolvedValueOnce({ ...baseSurvey, owner: undefined })
    const wrapper = await mountDetail()
    expect(shell(wrapper).props('watcher')).toEqual({ emails: [] })
  })

  it('routes back to the list when the survey cannot load', async () => {
    getApi.mockReset().mockRejectedValueOnce({ response: { status: 403 } })
    const wrapper = await mountDetail()
    expect(routerReplace).toHaveBeenCalledWith({ name: 'user-survey-' })
    expect(wrapper.findComponent({ name: 'FlotoLoadError' }).exists()).toBe(true)
  })

  it('backs out to the list, or to the backLink when given', async () => {
    const plain = await mountDetail()
    expect(plain.findComponent({ name: 'FlotoBackButton' }).props('to')).toEqual({
      name: 'user-survey-',
    })
    const linked = await mountDetail({ backLink: { name: 'elsewhere' } })
    expect(linked.findComponent({ name: 'FlotoBackButton' }).props('to')).toEqual({
      name: 'elsewhere',
    })
  })

  it('keeps the props API of the legacy orchestrator', () => {
    expect(Detail.props.moduleName.required).toBe(true)
    expect(Detail.props.resourceId.required).toBe(true)
    expect(Detail.props.disabled.default).toBe(false)
    expect(Detail.props.useTransition.default).toBe(false)
    expect(Object.keys(Detail.props)).toEqual(expect.arrayContaining(['onChange', 'backLink']))
  })
})

describe('UserSurveyDetail — tabs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getApi.mockReset().mockResolvedValue({ ...baseSurvey })
  })

  it.each([
    ['design', ['survey_form_tab', 'work', 'activity']],
    ['readytolaunch', ['survey_form_tab', 'work', 'activity']],
    ['live', ['survey_form_tab', 'survey_response_tab', 'work', 'activity']],
  ])('a %s survey gets %j', async (surveyStatus, ids) => {
    getApi.mockResolvedValueOnce({ ...baseSurvey, surveyStatus })
    expect(tabIds(await mountDetail())).toEqual(ids)
  })

  it('opens the survey form only in design', async () => {
    const design = await mountDetail()
    expect(shell(design).props('tabComponentProps')).toEqual({ disabled: false })
    getApi.mockResolvedValueOnce({ ...baseSurvey, surveyStatus: 'live' })
    const live = await mountDetail()
    expect(shell(live).props('tabComponentProps')).toEqual({ disabled: true })
  })

  it('runs Collaboration on the V2 thread, with no requester audience split', async () => {
    const wrapper = await mountDetail()
    const work = shell(wrapper)
      .props('allowedTabs')
      .find((t) => t.id === 'work')
    expect(work.componentProps).toMatchObject({
      alwaysEditable: true,
      audienceFilter: false,
      excludedTypesForCreate: ['collaborate', 'note'],
    })
  })

  it('lets an expired survey add a conclusion in Collaboration', async () => {
    getApi.mockResolvedValueOnce({ ...baseSurvey, surveyStatus: 'expired' })
    const wrapper = await mountDetail()
    const work = shell(wrapper)
      .props('allowedTabs')
      .find((t) => t.id === 'work')
    expect(work.component.name).toBe('AsyncComponentWrapper')
    expect(work.componentProps.excludedTypesForCreate).toEqual([
      'collaborate',
      'note',
      'conclusion',
    ])
    getApi.mockResolvedValueOnce({ ...baseSurvey, surveyStatus: 'live' })
    const live = await mountDetail()
    expect(
      shell(live)
        .props('allowedTabs')
        .find((t) => t.id === 'work').componentProps.excludedTypesForCreate
    ).toEqual(['collaborate', 'note'])
  })

  it('passes the response tab whether comments are allowed', async () => {
    getApi.mockResolvedValueOnce({ ...baseSurvey, surveyStatus: 'live', allowComments: true })
    const wrapper = await mountDetail()
    shell(wrapper).vm.$emit('update:activeTabKey', 'survey_response_tab')
    await nextTick()
    expect(shell(wrapper).props('tabComponentProps')).toEqual({ allowComments: true })
  })

  it('switches tab on the shell event', async () => {
    const wrapper = await mountDetail()
    shell(wrapper).vm.$emit('update:activeTabKey', 'activity')
    await nextTick()
    expect(shell(wrapper).props('activeTabKey')).toBe('activity')
  })

  it('remounts the active tab when its refresh is asked for', async () => {
    const wrapper = await mountDetail()
    shell(wrapper).vm.$emit('refresh', ['survey_form_tab'])
    await flushPromises()
    expect(shell(wrapper).props('tabRenderKey')).toBe(2)
  })

  it('jumps to the audit trail when it is refreshed from elsewhere', async () => {
    const wrapper = await mountDetail()
    await state(wrapper).refreshUserSurvey(['activity'])
    await nextTick()
    expect(shell(wrapper).props('activeTabKey')).toBe('activity')
  })

  it('leaves the tab alone on a plain refresh', async () => {
    const wrapper = await mountDetail()
    await state(wrapper).refreshUserSurvey(['not-a-tab'])
    expect(shell(wrapper).props('tabRenderKey')).toBe(1)
    expect(shell(wrapper).props('activeTabKey')).toBe('survey_form_tab')
  })

  it("renders a host's default slot in place of the tabs", async () => {
    const wrapper = await mountDetail({}, { default: '<div class="host-tabs" />' })
    expect(wrapper.find('.host-tabs').exists()).toBe(true)
  })
})

describe('UserSurveyDetail — actions and updates', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getApi.mockReset().mockResolvedValue({ ...baseSurvey })
    updateApi.mockReset().mockResolvedValue({ id: 7 })
    deleteApi.mockReset().mockResolvedValue({})
  })

  it('renders the action menu with the host disabled flag and update fn', async () => {
    const wrapper = await mountDetail({ disabled: true })
    const menu = wrapper.findComponent({ name: 'ActionMenu' })
    expect(menu.props('disabled')).toBe(true)
    expect(menu.props('updateApi')).toBe(state(wrapper).update)
  })

  it('archives and emits delete', async () => {
    const wrapper = await mountDetail()
    await wrapper.find('[data-test="archive"]').trigger('click')
    await flushPromises()
    expect(deleteApi).toHaveBeenCalledWith(7)
    expect(wrapper.emitted('delete')).toHaveLength(1)
  })

  it('refetches on the action menu refresh', async () => {
    const wrapper = await mountDetail()
    getApi.mockClear()
    await wrapper.find('[data-test="refresh"]').trigger('click')
    expect(getApi).toHaveBeenCalledWith(7)
  })

  it('offers Close only on an expired survey, behind the confirmation', async () => {
    expect((await mountDetail()).text()).not.toContain('close_module')
    getApi.mockResolvedValueOnce({ ...baseSurvey, surveyStatus: 'expired' })
    const wrapper = await mountDetail()
    const close = wrapper.findAll('.m-button').find((b) => b.text().includes('close_module'))
    await close.trigger('click')
    await flushPromises()
    expect(updateApi).not.toHaveBeenCalled()
    const modal = wrapper.findComponent({ name: 'ConfirmCloseModal' })
    expect(modal.text()).toContain('confirm_close')
    modal.vm.$emit('confirm', { surveyStatus: 'closed' })
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith({ id: 7, surveyStatus: 'closed' })
    expect(wrapper.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
  })

  it('dismisses the close confirmation without closing', async () => {
    const wrapper = await mountDetail()
    await state(wrapper).update({ surveyStatus: 'closed' })
    await nextTick()
    wrapper.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('hide')
    await nextTick()
    expect(wrapper.findComponent({ name: 'ConfirmCloseModal' }).exists()).toBe(false)
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('saves a sidebar change and merges the reply', async () => {
    updateApi.mockResolvedValueOnce({ owner: 12 })
    const onChange = vi.fn()
    const wrapper = await mountDetail({ onChange })
    shell(wrapper).vm.$emit('update:model-value', { owner: 12 })
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith({ id: 7, owner: 12 })
    expect(state(wrapper).userSurvey.owner).toBe(12)
    expect(onChange).toHaveBeenCalledWith({ owner: 12 })
  })

  it('refreshes on an empty update', async () => {
    const wrapper = await mountDetail()
    getApi.mockClear()
    await state(wrapper).update({})
    expect(getApi).toHaveBeenCalledWith(7)
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('forces a close past the confirmation when asked', async () => {
    const wrapper = await mountDetail()
    await state(wrapper).update({ surveyStatus: 'closed' }, true)
    expect(updateApi).toHaveBeenCalledWith({ id: 7, surveyStatus: 'closed' })
  })
})

describe('UserSurveyDetail — edit drawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getApi.mockReset().mockResolvedValue({ ...baseSurvey, validityDays: 3, description: 'd' })
    updateApi.mockReset().mockResolvedValue({ id: 7 })
  })

  it('opens from the header with the legacy fields', async () => {
    const wrapper = await mountDetail()
    shell(wrapper).vm.$emit('edit')
    await nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
    expect(wrapper.find('.stub-drawer').text()).toContain('edit_module:{"module":"SUR-7"}')
    const form = wrapper.findComponent({ name: 'UserSurveyForm' })
    expect(form.props('allowedFields')).toEqual([
      'displayName',
      'description',
      'surveyStartDate',
      'validityDays',
      'audienceCount',
    ])
    expect(form.props('formData')).toMatchObject({
      id: 7,
      displayName: 'Display 7',
      validityDays: 3,
      totalAudience: 10,
    })
  })

  it('saves through the survey update and closes', async () => {
    const wrapper = await mountDetail()
    shell(wrapper).vm.$emit('edit')
    await nextTick()
    state(wrapper).editFormData.displayName = 'Renamed'
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 7, displayName: 'Renamed' })
    )
    expect(state(wrapper).isEditingSurvey).toBe(false)
  })

  it('refuses an audience below the tenant minimum', async () => {
    getApi.mockResolvedValueOnce({ ...baseSurvey, totalAudience: 2 })
    const wrapper = await mountDetail()
    shell(wrapper).vm.$emit('edit')
    await nextTick()
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(errorToast).toHaveBeenCalledWith('validate_audience_count:{"count":2,"minSize":5}')
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('has no edit drawer on a closed survey', async () => {
    getApi.mockResolvedValueOnce({ ...baseSurvey, surveyStatus: 'closed' })
    const wrapper = await mountDetail()
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).exists()).toBe(false)
  })
})
