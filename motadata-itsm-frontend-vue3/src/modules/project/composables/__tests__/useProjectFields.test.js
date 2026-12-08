import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))

const hasProjectRequesterLicense = ref(false)
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense }),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({
    priorities: ref([{ id: 2, name: 'High', color: '#f00' }]),
  }),
}))
vi.mock('@/modules/project/helpers/status', () => ({
  default: () => [
    { key: 'open', text: 'Open', color: '#ff0' },
    { key: 'closed', text: 'Closed', color: '#0f0' },
  ],
}))

import { useProjectFields } from '@/modules/project/composables/useProjectFields'

const FORM_FIELDS = [
  'priorityId',
  'projectTypeId',
  'technicianId',
  'tags',
  'riskTypeId',
  'locationId',
  'vendorId',
  'startDate',
  'endDate',
]

function makeProps(overrides = {}) {
  return { resource: {}, moduleName: 'project', disabled: false, isPortal: false, ...overrides }
}

function makeApi(props, opts = {}) {
  return useProjectFields(props, {
    emit: vi.fn(),
    searchQuery: ref(''),
    isPinned: () => false,
    availableFields: ref(FORM_FIELDS),
    disabledFields: ref([]),
    ...opts,
  })
}

// Everything not gated by the form's field list or a `when` — the panel shows
// '---' rather than hiding the row.
const ALWAYS_VISIBLE = [
  'status',
  'milestones',
  'tasks',
  'completion',
  'projectSource',
  'planningStartDate',
  'implementationStartDate',
  'createdAt',
  'createdBy',
  'lastUpdatedBy',
]

describe('useProjectFields — field table', () => {
  it('exposes every ungated field, in legacy order, with a label and a component', () => {
    const api = makeApi(makeProps(), { availableFields: ref([]) })
    expect(api.unpinnedFieldKeys.value).toEqual(ALWAYS_VISIBLE)
    api.unpinnedFieldKeys.value.forEach((key) => {
      expect(api.fieldLabel(key), key).toBeTruthy()
      expect(api.fieldComponent(key), key).toBeTruthy()
    })
  })

  it('offers the form-driven fields only when the project form carries them', () => {
    const api = makeApi(makeProps())
    const keys = api.unpinnedFieldKeys.value
    FORM_FIELDS.forEach((key) => expect(keys, key).toContain(key))
  })

  it('groups fields into key / more / system sections', () => {
    const api = makeApi(makeProps())
    const bySection = api.unpinnedFieldKeysBySection.value
    expect(bySection.key).toEqual([
      'status',
      'priorityId',
      'projectTypeId',
      'technicianId',
      'milestones',
      'tasks',
      'completion',
      'endDate',
      'tags',
    ])
    expect(bySection.more).toEqual([
      'riskTypeId',
      'locationId',
      'vendorId',
      'projectSource',
      'startDate',
      'planningStartDate',
      'implementationStartDate',
    ])
    expect(bySection.system).toEqual(['createdAt', 'createdBy', 'lastUpdatedBy'])
  })

  it('renders the status dot from the project status map', () => {
    const api = makeApi(makeProps({ resource: { projectStatus: 'open' } }))
    expect(api.fieldProps('status')).toEqual({ text: 'Open', color: '#ff0' })
  })

  it('falls back to --- for an unknown status', () => {
    const api = makeApi(makeProps({ resource: { projectStatus: 'weird' } }))
    expect(api.fieldProps('status').text).toBe('---')
  })

  it('renders the counters as text, defaulting to 0', () => {
    const api = makeApi(makeProps({ resource: { completedTask: 4 } }))
    expect(api.fieldProps('milestones').text).toBe('0')
    expect(api.fieldProps('tasks').text).toBe('4')
  })

  it('draws completion as the shared line progress bar with a percentage label', () => {
    const empty = makeApi(makeProps()).fieldProps('completion')
    expect(empty).toMatchObject({
      modelValue: 0,
      type: 'line',
      size: ['calc(96px + 2em + 8px)', 4],
    })
    const api = makeApi(makeProps({ resource: { completedProject: 58 } }))
    expect(api.fieldComponent('completion').name).toBe('ProgressViewer')
    const label = api.fieldProps('completion').format(58)
    expect(label.children).toBe('58%')
    expect(label.props.class).toContain('text-detail')
  })

  it('pairs the end date and the bookkeeping dates with a timeago sub-line', () => {
    const api = makeApi(makeProps({ resource: { endDate: 111, createdAt: 222, updatedTime: 333 } }))
    expect(api.fieldProps('endDate')).toEqual({ text: 'dt:111', subText: 'ta:111' })
    expect(api.fieldProps('createdAt')).toEqual({ text: 'dt:222', subText: 'ta:222' })
    expect(api.fieldProps('updatedTime')).toEqual({ text: 'dt:333', subText: 'ta:333' })
  })

  it('shows closed and last-updated dates only once they are set', () => {
    const empty = makeApi(makeProps())
    expect(empty.unpinnedFieldKeys.value).not.toContain('closedTime')
    expect(empty.unpinnedFieldKeys.value).not.toContain('updatedTime')
    const closed = makeApi(makeProps({ resource: { closedTime: 5, updatedTime: 6 } }))
    expect(closed.unpinnedFieldKeysBySection.value.system).toEqual([
      'closedTime',
      'updatedTime',
      'createdAt',
      'createdBy',
      'lastUpdatedBy',
    ])
  })

  it('translates the project source through its option map', () => {
    const api = makeApi(makeProps({ resource: { projectSource: 'manual' } }))
    expect(api.fieldProps('projectSource').text).toBe('manual')
    expect(makeApi(makeProps()).fieldProps('projectSource').text).toBe('---')
  })

  it('swaps the owner picker to requesters under a requester license', () => {
    hasProjectRequesterLicense.value = false
    expect(makeApi(makeProps()).fieldComponent('technicianId')).toBe('FlotoTechnicianPicker')
    hasProjectRequesterLicense.value = true
    expect(makeApi(makeProps()).fieldComponent('technicianId')).toBe('FlotoRequesterPicker')
    hasProjectRequesterLicense.value = false
  })

  it('re-resolves the owner picker when the license flips after setup', () => {
    hasProjectRequesterLicense.value = false
    const api = makeApi(makeProps())
    expect(api.fieldComponent('technicianId')).toBe('FlotoTechnicianPicker')
    hasProjectRequesterLicense.value = true
    expect(api.fieldComponent('technicianId')).toBe('FlotoRequesterPicker')
    hasProjectRequesterLicense.value = false
  })

  it('wires editable pickers to emit the patch and honours portal-disabled fields', () => {
    const emit = vi.fn()
    const api = makeApi(makeProps({ resource: { riskTypeId: 1, locationId: 2 } }), {
      emit,
      disabledFields: ref(['locationId']),
    })
    const risk = api.fieldProps('riskTypeId')
    expect(risk.disabled).toBe(false)
    risk['onUpdate:modelValue'](9)
    expect(emit).toHaveBeenCalledWith('update:modelValue', { riskTypeId: 9 })

    const location = api.fieldProps('locationId')
    expect(location.disabled).toBe(true)
    expect(location.placeholder).toBe('---')
    expect(location.fullPath).toBe(true)
  })

  it('disables every editable field on a read-only project', () => {
    const api = makeApi(makeProps({ disabled: true }))
    expect(api.fieldProps('priorityId').disabled).toBe(true)
    expect(api.fieldProps('tags').disabled).toBe(true)
    expect(api.fieldProps('vendorId').disabled).toBe(true)
  })

  it('keeps user drawers closed to portal requesters', () => {
    const api = makeApi(makeProps({ isPortal: true, resource: { createdBy: 3 } }))
    expect(api.fieldProps('createdBy')).toMatchObject({ userId: 3, disabled: true })
    expect(api.fieldProps('lastUpdatedBy').disabled).toBe(true)
  })

  it('filters by label on search', () => {
    const api = makeApi(makeProps(), { searchQuery: ref('planning') })
    expect(api.unpinnedFieldKeys.value).toEqual(['planningStartDate'])
  })

  it('moves pinned fields out of their section', () => {
    const api = makeApi(makeProps(), { isPinned: (key) => key === 'status' })
    expect(api.pinnedFieldKeys.value).toEqual(['status'])
    expect(api.unpinnedFieldKeysBySection.value.key).not.toContain('status')
  })
})
