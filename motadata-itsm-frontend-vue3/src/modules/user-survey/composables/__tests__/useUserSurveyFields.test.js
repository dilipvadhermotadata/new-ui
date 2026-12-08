/**
 * Test type: Unit
 * Covers: modules/user-survey/composables/useUserSurveyFields.js
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))
vi.mock('@/components/data-picker/service-catalog-picker.vue', () => ({
  default: { name: 'ServiceCatalogPicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))
const isPortalLogin = ref(false)
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isPortalLogin }) }))
const enableMsp = ref(false)
vi.mock('@/state/msp-config/helpers', () => ({ useMspConfigComputed: () => ({ enableMsp }) }))

import { useUserSurveyFields } from '@/modules/user-survey/composables/useUserSurveyFields'

function makeApi(propOverrides = {}, opts = {}) {
  const props = { resource: {}, moduleName: 'user_survey', disabled: false, ...propOverrides }
  const emit = vi.fn()
  const api = useUserSurveyFields(props, {
    emit,
    searchQuery: ref(''),
    isPinned: () => false,
    ...opts,
  })
  return { api, emit }
}

const keys = (api) => api.unpinnedFieldKeys.value

describe('useUserSurveyFields — which fields show', () => {
  beforeEach(() => {
    isPortalLogin.value = false
    enableMsp.value = false
  })

  it('shows company only with MSP on, as the legacy sidebar did', () => {
    expect(keys(makeApi().api)).not.toContain('companyId')
    enableMsp.value = true
    expect(keys(makeApi().api)).toContain('companyId')
  })

  it('hides the last-updated date on a portal login', () => {
    expect(keys(makeApi().api)).toContain('updatedAt')
    isPortalLogin.value = true
    expect(keys(makeApi().api)).not.toContain('updatedAt')
  })

  it('shows the cancelled and closed dates only once set', () => {
    expect(keys(makeApi().api)).not.toContain('lastCancelledTime')
    expect(keys(makeApi().api)).not.toContain('lastClosedTime')
    const { api } = makeApi({ resource: { lastCancelledTime: 5, lastClosedTime: 6 } })
    expect(keys(api)).toEqual(expect.arrayContaining(['lastCancelledTime', 'lastClosedTime']))
  })

  it('sorts fields into key, more and system sections', () => {
    const { api } = makeApi()
    const sections = api.unpinnedFieldKeysBySection.value
    expect(sections.key).toEqual([
      'surveyStatus',
      'owner',
      'surveyStartDate',
      'surveyEndDate',
      'serviceCatalogId',
      'departmentId',
      'locationId',
      'tags',
    ])
    expect(sections.more).toEqual(['totalAudience', 'externalEmails', 'requesterGroup', 'source'])
    expect(sections.system).toEqual(['updatedAt', 'createdBy', 'createdAt'])
  })

  it('moves pinned fields out of their section', () => {
    const { api } = makeApi({}, { isPinned: (k) => k === 'tags' })
    expect(api.pinnedFieldKeys.value).toEqual(['tags'])
    expect(api.unpinnedFieldKeysBySection.value.key).not.toContain('tags')
  })

  it('filters by label search', () => {
    const { api } = makeApi({}, { searchQuery: ref('LOCAT') })
    expect(keys(api)).toEqual(['locationId'])
  })

  it('filters empty / filled fields on the record value', () => {
    const resource = { owner: 3, tags: ['a'] }
    const filled = makeApi({ resource }, { fieldFilter: ref('filled') }).api
    expect(keys(filled)).toEqual(['owner', 'tags'])
    const empty = makeApi({ resource }, { fieldFilter: ref('empty') }).api
    expect(keys(empty)).not.toContain('owner')
  })
})

describe('useUserSurveyFields — values and edit gates', () => {
  it('reads status with its label and colour, never as a picker', () => {
    const { api } = makeApi({ resource: { surveyStatus: 'readytolaunch' } })
    expect(api.fieldComponent('surveyStatus').name).toBe('ReadonlyDotValue')
    expect(api.fieldProps('surveyStatus')).toEqual({
      text: 'ready_to_launch',
      color: 'var(--primary)',
    })
  })

  it('prints the survey dates as absolute values, like the legacy duration', () => {
    const { api } = makeApi({ resource: { surveyStartDate: -100, surveyEndDate: 200 } })
    expect(api.fieldProps('surveyStartDate').text).toBe('dt:100')
    expect(api.fieldProps('surveyEndDate').text).toBe('dt:200')
    expect(makeApi().api.fieldProps('surveyStartDate').text).toBe('---')
  })

  it.each(['owner', 'serviceCatalogId', 'departmentId', 'locationId', 'tags'])(
    '%s is editable on an open survey and locked on a closed one',
    (key) => {
      expect(makeApi().api.fieldProps(key).disabled).toBe(false)
      expect(makeApi({ disabled: true }).api.fieldProps(key).disabled).toBe(true)
    }
  )

  it('keeps the audience block read-only', () => {
    const { api } = makeApi({ resource: { totalAudience: 12, source: 'scheduler' } })
    expect(api.fieldProps('externalEmails').disabled).toBe(true)
    expect(api.fieldProps('requesterGroup').disabled).toBe(true)
    expect(api.fieldProps('totalAudience').text).toBe('12')
    expect(api.fieldProps('source').text).toBe('scheduler')
  })

  it.each([
    ['owner', 'onUpdate:modelValue', 4, { owner: 4 }],
    ['serviceCatalogId', 'onChange', 5, { serviceCatalogId: 5 }],
    ['departmentId', 'onChange', 6, { departmentId: 6 }],
    ['locationId', 'onChange', 7, { locationId: 7 }],
    ['tags', 'onChange', ['x'], { tags: ['x'] }],
  ])('%s emits its change as a patch', (key, listener, value, patch) => {
    const { api, emit } = makeApi()
    api.fieldProps(key)[listener](value)
    expect(emit).toHaveBeenCalledWith('update:model-value', patch)
  })

  it('emits a company change when MSP is on', () => {
    enableMsp.value = true
    const { api, emit } = makeApi()
    api.fieldProps('companyId').onChange(8)
    expect(emit).toHaveBeenCalledWith('update:model-value', { companyId: 8 })
    enableMsp.value = false
  })

  it('shows the dates with their relative time', () => {
    const { api } = makeApi({ resource: { updatedAt: 9 } })
    expect(api.fieldProps('updatedAt')).toEqual({ text: 'dt:9', subText: 'ta:9' })
    expect(api.fieldProps('createdAt')).toEqual({ text: '---', subText: undefined })
  })

  it('hands the creator to the user drawer', () => {
    const { api } = makeApi({ resource: { createdBy: 3 } })
    expect(api.fieldComponent('createdBy')).toBe('FlotoUserDrawer')
    expect(api.fieldProps('createdBy')).toMatchObject({ userId: 3, showAvatar: true })
  })
})
