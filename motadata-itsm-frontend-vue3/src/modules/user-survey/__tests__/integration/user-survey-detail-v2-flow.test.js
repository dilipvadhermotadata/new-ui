/**
 * Test type: Integration
 * Covers: user-survey detail.vue driving its real V2 shell, header, meta row, sidebar
 * and field table against fresh stores — the flows the legacy page offered.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const push = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push, replace: vi.fn(), resolve: () => ({ href: '/x' }) }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
const getModuleRoute = vi.fn((mod, action, opts) => ({ name: `${mod}.${action}`, ...opts }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute, getRoute: vi.fn() }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => ({ name: 'list' })) }),
}))
const getApi = vi.fn()
const updateApi = vi.fn((data) => Promise.resolve(data))
const deleteApi = vi.fn(() => Promise.resolve())
vi.mock('@/modules/user-survey/user-survey-api', () => ({
  getApi: (...a) => getApi(...a),
  updateApi: (...a) => updateApi(...a),
  deleteApi: (...a) => deleteApi(...a),
  validateAudienceApi: vi.fn(() => Promise.resolve({ audienceCount: 100 })),
}))
// The menu's drawers each load their own data; the menu itself is unit-tested.
vi.mock('@/modules/user-survey/components/action-menu.vue', () => ({
  default: {
    name: 'ActionMenu',
    props: ['userSurvey', 'disabled', 'updateApi'],
    template: '<div class="action-menu" />',
  },
}))

import { usePageStore } from '@/state/page/pageStore'
import UserSurveyDetail from '@/modules/user-survey/components/detail.vue'

const FlotoContentLoader = { template: '<div><slot /></div>' }
// Header actions sit in tooltip triggers; the global stub renders only the default slot.
const MTooltip = { template: '<div><slot name="trigger" /><slot /></div>' }

async function open(survey, props = {}) {
  getApi.mockResolvedValue({ id: 7, name: 'SUR-7', displayName: 'Pulse', ...survey })
  const wrapper = mount(UserSurveyDetail, {
    props: { resourceId: 7, moduleName: 'user_survey', ...props },
    global: { stubs: { FlotoContentLoader, MTooltip } },
  })
  await flushPromises()
  return wrapper
}

const header = (w) => w.findComponent({ name: 'UserSurveyDetailHeaderV2' })
const editButton = (w) => header(w).find('[aria-label="edit"]')
const fieldRow = (w, label) =>
  w.findAllComponents({ name: 'PinnableFieldRow' }).find((r) => r.props('label') === label)
const metaKeys = (w) =>
  w
    .findComponent({ name: 'DetailMetaRow' })
    .props('entries')
    .map((e) => e.key)
const setup = (w) => w.vm.$.setupState

describe('User survey detail V2 — layout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('heads the page with the survey id pill and display name', async () => {
    const w = await open({ surveyStatus: 'design' })
    const shared = w.findComponent({ name: 'DetailHeaderV2' })
    expect(shared.props('pillText')).toBe('SUR-7')
    expect(shared.props('titleText')).toBe('Pulse')
  })

  it('shows the description like a ticket description, with its author', async () => {
    const w = await open({ surveyStatus: 'design', description: '<p>Rate us</p>', createdBy: 3 })
    expect(w.find('.dv2-desc-text').html()).toContain('Rate us')
    expect(w.find('.dv2-desc-time').text()).toBe('created_at_ago')
  })

  it('carries the legacy header rows in the meta strip, with response counts while live', async () => {
    const design = await open({ surveyStatus: 'design', owner: 2 })
    expect(metaKeys(design)).toEqual([
      'createdAt',
      'status',
      'owner',
      'surveyStartDate',
      'surveyEndDate',
    ])
    const live = await open({ surveyStatus: 'live', totalRequests: 4 })
    expect(metaKeys(live)).toEqual(
      expect.arrayContaining([
        'totalRequests',
        'receivedResponses',
        'pendingResponses',
        'completion',
      ])
    )
  })

  // Notifications moved from a tab to the sidebar rail, as on ticket.
  it('keeps the survey, response, collaboration and audit tabs', async () => {
    const w = await open({ surveyStatus: 'expired' })
    const ids = w
      .findComponent({ name: 'UserSurveyDetailV2' })
      .props('allowedTabs')
      .map((t) => t.id)
    expect(ids).toEqual(['survey_form_tab', 'survey_response_tab', 'work', 'activity'])
    expect(w.find('.detail-v2-tab-bar').exists()).toBe(true)
  })

  it('renders no guided tour', async () => {
    const w = await open({ surveyStatus: 'design' })
    expect(w.findComponent({ name: 'GuidedTour' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'DetailTourTrigger' }).exists()).toBe(false)
  })
})

describe('User survey detail V2 — editing', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('saves a sidebar assignee change through the survey update', async () => {
    const w = await open({ surveyStatus: 'live', owner: 2 })
    const row = fieldRow(w, 'assignee')
    expect(row.props('componentProps').disabled).toBe(false)
    row.props('componentProps')['onUpdate:modelValue'](9)
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith({ id: 7, owner: 9 })
  })

  it('saves a tags change, as the legacy tags row did', async () => {
    const w = await open({ surveyStatus: 'design', tags: ['a'] })
    fieldRow(w, 'tags').props('componentProps').onChange(['a', 'b'])
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith({ id: 7, tags: ['a', 'b'] })
  })

  it.each(['closed', 'cancelled'])('locks fields and edit on a %s survey', async (s) => {
    const w = await open({ surveyStatus: s })
    for (const label of ['assignee', 'service_catalog', 'department', 'location', 'tags']) {
      expect(fieldRow(w, label).props('componentProps').disabled).toBe(true)
    }
    expect(editButton(w).exists()).toBe(false)
  })

  it('reads status only, never as a picker', async () => {
    const w = await open({ surveyStatus: 'live' })
    const row = fieldRow(w, 'status')
    expect(row.props('component').name).toBe('ReadonlyDotValue')
    expect(row.props('componentProps').text).toBe('live')
    expect(w.findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(false)
  })

  it('opens the edit drawer from the header pencil', async () => {
    const w = await open({ surveyStatus: 'design', totalAudience: 100 })
    await editButton(w).trigger('click')
    await nextTick()
    expect(setup(w).isEditingSurvey).toBe(true)
    expect(setup(w).editFormData).toMatchObject({ id: 7, displayName: 'Pulse' })
  })
})

describe('User survey detail V2 — actions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('closes an expired survey after confirmation', async () => {
    const w = await open({ surveyStatus: 'expired' })
    const close = w.findAll('.stub-MButton').find((b) => b.text().includes('close_module'))
    await close.trigger('click')
    await flushPromises()
    expect(updateApi).not.toHaveBeenCalled()
    w.findComponent({ name: 'ConfirmCloseModal' }).vm.$emit('confirm', { surveyStatus: 'closed' })
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith({ id: 7, surveyStatus: 'closed' })
  })

  it('keeps the action menu in the header', async () => {
    const w = await open({ surveyStatus: 'design' })
    expect(header(w).findComponent({ name: 'ActionMenu' }).exists()).toBe(true)
  })

  // Replaces the legacy view.vue buttons: same list order, same user-survey.view route.
  it('walks to the next survey of the loaded list from the header', async () => {
    usePageStore().setListIds('user_survey', [7, 8])
    const w = await open({ surveyStatus: 'design' })
    expect(w.find('[aria-label="previous"]').exists()).toBe(false)
    await w.find('[aria-label="next"]').trigger('click')
    expect(getModuleRoute).toHaveBeenCalledWith('user-survey', 'view', { params: { id: 8 } })
    expect(push).toHaveBeenCalledWith({ name: 'user-survey.view', params: { id: 8 } })
    sessionStorage.clear()
  })
})
