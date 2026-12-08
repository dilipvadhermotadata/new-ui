import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, src) => ({
    field,
    op,
    value,
    type,
    src,
  })),
}))
vi.mock('@modules/users/users-api', () => ({
  getUsersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@components/item-selection-list/user-list.vue', () => ({
  default: {
    name: 'UserList',
    template: '<div class="user-list-stub" />',
  },
}))
vi.mock('../../../project-api', () => ({
  getMembersApi: vi.fn().mockResolvedValue({ items: [] }),
}))

// Mutable license flag so individual tests can override
let hasProjectRequesterLicenseRef = ref(false)
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: hasProjectRequesterLicenseRef,
  }),
}))

import MemberContainerForm from '../member-container-form.vue'
import { getUsersApi } from '@modules/users/users-api'
import { buildRelationalQualificationStructure } from '@data/qualification'

const baseProps = {
  createFn: vi.fn().mockResolvedValue({}),
  resource: { id: 1, name: 'P-001' },
  resourceId: 1,
  availableMemberIds: [{ memberId: 10, roleId: 0 }],
}

function mountForm(propsOverrides = {}) {
  return shallowMount(MemberContainerForm, {
    props: { ...baseProps, ...propsOverrides },
  })
}

describe('MemberContainerForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    hasProjectRequesterLicenseRef.value = false
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // ─── Rendering ────────────────────────────────────────────────────────────

  it('renders without errors', () => {
    const wrapper = mountForm()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDrawerForm', () => {
    const wrapper = mountForm()
    expect(wrapper.html().toLowerCase()).toContain('flotodrawerform')
  })

  it('renders with correct props', () => {
    const wrapper = mountForm()
    expect(wrapper.props('resourceId')).toBe(1)
    expect(wrapper.props('createFn')).toBeDefined()
  })

  it('accepts resource prop', () => {
    const wrapper = mountForm()
    expect(wrapper.props('resource')).toEqual({ id: 1, name: 'P-001' })
  })

  it('accepts availableMemberIds prop', () => {
    const wrapper = mountForm()
    expect(wrapper.props('availableMemberIds')).toEqual([{ memberId: 10, roleId: 0 }])
  })

  it('renders html content', () => {
    const wrapper = mountForm()
    expect(wrapper.html().length).toBeGreaterThan(0)
  })

  // ─── fetchUsers – memberId branch ─────────────────────────────────────────

  it('fetchUsers extracts memberId when member has memberId property', async () => {
    const wrapper = mountForm({
      availableMemberIds: [
        { memberId: 10, roleId: 0 },
        { memberId: 20, roleId: 1 },
      ],
    })
    const searchCriterias = { quals: [], type: 'FlatQualificationRest' }
    await wrapper.vm.fetchUsers('technician', searchCriterias, 10, 0)

    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'user.id',
      'not_in',
      [10, 20],
      'long'
    )
  })

  it('fetchUsers uses raw value when member does NOT have memberId property', async () => {
    const wrapper = mountForm({
      availableMemberIds: [42, 55],
    })
    const searchCriterias = { quals: [], type: 'FlatQualificationRest' }
    await wrapper.vm.fetchUsers('technician', searchCriterias, 10, 0)

    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'user.id',
      'not_in',
      [42, 55],
      'long'
    )
  })

  it('fetchUsers handles mixed array (some with memberId, some without)', async () => {
    const wrapper = mountForm({
      availableMemberIds: [{ memberId: 10, roleId: 0 }, 99],
    })
    const searchCriterias = { quals: [], type: 'FlatQualificationRest' }
    await wrapper.vm.fetchUsers('technician', searchCriterias, 10, 0)

    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'user.id',
      'not_in',
      [10, 99],
      'long'
    )
  })

  it('fetchUsers does NOT push cxoUser quals when hasProjectRequesterLicense is false', async () => {
    hasProjectRequesterLicenseRef.value = false
    const wrapper = mountForm()
    const searchCriterias = { quals: [], type: 'FlatQualificationRest' }
    await wrapper.vm.fetchUsers('technician', searchCriterias, 10, 0)

    const calls = buildRelationalQualificationStructure.mock.calls
    const cxoCalls = calls.filter(([field]) => field === 'cxoUser')
    expect(cxoCalls).toHaveLength(0)
  })

  it('fetchUsers pushes 2 cxoUser quals when hasProjectRequesterLicense is true', async () => {
    hasProjectRequesterLicenseRef.value = true
    const wrapper = mountForm()
    const searchCriterias = { quals: [], type: 'FlatQualificationRest' }
    await wrapper.vm.fetchUsers('requester', searchCriterias, 10, 0)

    const calls = buildRelationalQualificationStructure.mock.calls
    const cxoCalls = calls.filter(([field]) => field === 'cxoUser')
    expect(cxoCalls).toHaveLength(2)

    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'cxoUser',
      'equal',
      false,
      'boolean',
      'db'
    )
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'cxoUser',
      'equal',
      true,
      'boolean',
      'db'
    )
  })

  it('fetchUsers merges searchCriterias.quals into updatedCriteria', async () => {
    const wrapper = mountForm()
    const extraQual = { field: 'name', op: 'contains', value: 'test' }
    const searchCriterias = { quals: [extraQual], type: 'FlatQualificationRest' }
    await wrapper.vm.fetchUsers('technician', searchCriterias, 5, 0)

    const callArg = getUsersApi.mock.calls[0][2]
    expect(callArg.quals).toContainEqual(extraQual)
  })

  it('fetchUsers defaults criteria type to FlatQualificationRest when not provided', async () => {
    const wrapper = mountForm()
    const searchCriterias = { quals: [] }
    await wrapper.vm.fetchUsers('technician', searchCriterias, 5, 0)

    const callArg = getUsersApi.mock.calls[0][2]
    expect(callArg.type).toBe('FlatQualificationRest')
  })

  it('fetchUsers preserves criteria type when provided', async () => {
    const wrapper = mountForm()
    const searchCriterias = { quals: [], type: 'NestedQualification' }
    await wrapper.vm.fetchUsers('technician', searchCriterias, 5, 0)

    const callArg = getUsersApi.mock.calls[0][2]
    expect(callArg.type).toBe('NestedQualification')
  })

  it('fetchUsers calls getUsersApi with correct arguments', async () => {
    const wrapper = mountForm()
    const searchCriterias = { quals: [], type: 'FlatQualificationRest' }
    await wrapper.vm.fetchUsers('technician', searchCriterias, 25, 50)

    expect(getUsersApi).toHaveBeenCalledTimes(1)
    expect(getUsersApi).toHaveBeenCalledWith('technician', {}, expect.any(Object), 25, 50)
  })

  it('fetchUsers returns the result of getUsersApi', async () => {
    getUsersApi.mockResolvedValueOnce({ items: [{ id: 5 }], total: 1 })
    const wrapper = mountForm()
    const searchCriterias = { quals: [], type: 'FlatQualificationRest' }
    const result = await wrapper.vm.fetchUsers('technician', searchCriterias, 10, 0)

    expect(result).toEqual({ items: [{ id: 5 }], total: 1 })
  })

  // ─── handleSubmit ─────────────────────────────────────────────────────────

  it('handleSubmit calls createFn with resourceId and formData merged', async () => {
    const createFn = vi.fn().mockResolvedValue({})
    const wrapper = mountForm({ createFn, resourceId: 7 })

    await wrapper.vm.handleSubmit()

    expect(createFn).toHaveBeenCalledWith(expect.objectContaining({ id: 7 }))
  })

  it('handleSubmit emits hide after 400ms on success', async () => {
    vi.useFakeTimers()
    const createFn = vi.fn().mockResolvedValue({})
    const wrapper = mountForm({ createFn })

    const submitPromise = wrapper.vm.handleSubmit()
    await submitPromise

    expect(wrapper.emitted('hide')).toBeUndefined()
    vi.advanceTimersByTime(400)
    expect(wrapper.emitted('hide')).toBeTruthy()
    expect(wrapper.emitted('hide')).toHaveLength(1)
  })

  it('handleSubmit does NOT emit hide before 400ms', async () => {
    vi.useFakeTimers()
    const createFn = vi.fn().mockResolvedValue({})
    const wrapper = mountForm({ createFn })

    const submitPromise = wrapper.vm.handleSubmit()
    await submitPromise

    vi.advanceTimersByTime(399)
    expect(wrapper.emitted('hide')).toBeUndefined()
  })

  it('handleSubmit resets processing in finally on success', async () => {
    vi.useFakeTimers()
    const createFn = vi.fn().mockResolvedValue({})
    const wrapper = mountForm({ createFn })

    await wrapper.vm.handleSubmit()

    // processing should be false after finally runs
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit resets processing in finally on failure', async () => {
    vi.useFakeTimers()
    const createFn = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = mountForm({ createFn })

    try {
      await wrapper.vm.handleSubmit()
    } catch {
      // expected
    }

    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleSubmit does not emit hide on createFn rejection', async () => {
    vi.useFakeTimers()
    const createFn = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = mountForm({ createFn })

    try {
      await wrapper.vm.handleSubmit()
    } catch {
      // expected
    }

    vi.advanceTimersByTime(1000)
    expect(wrapper.emitted('hide')).toBeUndefined()
  })

  it('handleSubmit merges current formData into createFn call', async () => {
    vi.useFakeTimers()
    const createFn = vi.fn().mockResolvedValue({})
    const wrapper = mountForm({ createFn, resourceId: 3 })

    // Simulate a prior target selection
    wrapper.vm.handleTargetSelection([{ id: 99 }])
    await wrapper.vm.handleSubmit()

    expect(createFn).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 3,
        projectMemberDetails: expect.any(Array),
      })
    )
  })

  // ─── handleCancel ─────────────────────────────────────────────────────────

  it('handleCancel emits hide after 400ms', async () => {
    vi.useFakeTimers()
    const wrapper = mountForm()

    wrapper.vm.handleCancel()

    expect(wrapper.emitted('hide')).toBeUndefined()
    vi.advanceTimersByTime(400)
    expect(wrapper.emitted('hide')).toBeTruthy()
    expect(wrapper.emitted('hide')).toHaveLength(1)
  })

  it('handleCancel does NOT emit hide before 400ms', () => {
    vi.useFakeTimers()
    const wrapper = mountForm()

    wrapper.vm.handleCancel()

    vi.advanceTimersByTime(399)
    expect(wrapper.emitted('hide')).toBeUndefined()
  })

  // ─── handleTargetSelection ────────────────────────────────────────────────

  it('handleTargetSelection maps event ids to { memberId, roleId: 0 } objects', () => {
    const wrapper = mountForm({ availableMemberIds: [] })

    wrapper.vm.handleTargetSelection([{ id: 5 }, { id: 6 }])

    expect(wrapper.vm.formData.projectMemberDetails).toEqual(
      expect.arrayContaining([
        { memberId: 5, roleId: 0 },
        { memberId: 6, roleId: 0 },
      ])
    )
  })

  it('handleTargetSelection concatenates with availableMemberIds', () => {
    const wrapper = mountForm({
      availableMemberIds: [{ memberId: 10, roleId: 0 }],
    })

    wrapper.vm.handleTargetSelection([{ id: 20 }])

    expect(wrapper.vm.formData.projectMemberDetails).toEqual([
      { memberId: 20, roleId: 0 },
      { memberId: 10, roleId: 0 },
    ])
  })

  it('handleTargetSelection produces empty array when both event and availableMemberIds are empty', () => {
    const wrapper = mountForm({ availableMemberIds: [] })

    wrapper.vm.handleTargetSelection([])

    expect(wrapper.vm.formData.projectMemberDetails).toEqual([])
  })

  it('handleTargetSelection preserves other formData fields', () => {
    const wrapper = mountForm({ availableMemberIds: [] })

    // Pre-populate formData with another field
    wrapper.vm.formData = { someOtherField: 'value' }
    wrapper.vm.handleTargetSelection([{ id: 1 }])

    expect(wrapper.vm.formData.someOtherField).toBe('value')
    expect(wrapper.vm.formData.projectMemberDetails).toEqual([{ memberId: 1, roleId: 0 }])
  })

  it('handleTargetSelection with multiple availableMemberIds appends all', () => {
    const wrapper = mountForm({
      availableMemberIds: [
        { memberId: 10, roleId: 0 },
        { memberId: 11, roleId: 1 },
      ],
    })

    wrapper.vm.handleTargetSelection([{ id: 30 }])

    expect(wrapper.vm.formData.projectMemberDetails).toEqual([
      { memberId: 30, roleId: 0 },
      { memberId: 10, roleId: 0 },
      { memberId: 11, roleId: 1 },
    ])
  })

  it('handleTargetSelection assigns roleId 0 regardless of source event data', () => {
    const wrapper = mountForm({ availableMemberIds: [] })

    wrapper.vm.handleTargetSelection([{ id: 7, roleId: 99, name: 'Alice' }])

    expect(wrapper.vm.formData.projectMemberDetails[0]).toEqual({ memberId: 7, roleId: 0 })
  })
})
