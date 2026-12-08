import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/technician', () => ({
  useTechnicianStore: vi.fn(() => ({
    technicianOptions: [
      { key: 0, id: 0, text: 'Unassigned', name: 'Unassigned' },
      {
        key: 1,
        id: 1,
        text: 'Tech 1',
        name: 'Tech 1',
        avatar: 'a1',
        groups: [10],
        blocked: false,
        isSuperAdmin: false,
      },
      {
        key: 2,
        id: 2,
        text: 'Tech 2',
        name: 'Tech 2',
        avatar: 'a2',
        groups: [20],
        blocked: false,
        isSuperAdmin: false,
        isTenant: true,
      },
      {
        key: 3,
        id: 3,
        text: 'Tech Blocked',
        name: 'Tech Blocked',
        blocked: true,
        isSuperAdmin: false,
        groups: [10],
      },
    ],
  })),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceStore: vi.fn(() => ({
    isRtl: false,
    thresholdLeaveBalance: 5,
  })),
}))
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: vi.fn(() => ({
    isPortalLogin: false,
  })),
}))
const mockGetUsersApi = vi.fn().mockResolvedValue({ items: [{ id: 9, name: 'Archived' }] })
const mockGetActiveTechniciansApi = vi.fn().mockResolvedValue({ 1: true })
vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: (...args) => mockGetUsersApi(...args),
  getUsersPublicApi: vi.fn().mockResolvedValue({ items: [] }),
  getActiveTechniciansApi: (...args) => mockGetActiveTechniciansApi(...args),
}))
vi.mock('../../data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))
vi.mock('@/utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))
vi.mock('@/components/technician-availability-status.vue', () => ({
  default: {
    name: 'TechnicianAvailabilityStatus',
    template: '<span class="stub-TechnicianAvailabilityStatus" />',
    props: ['userId', 'loggedInTechnicians'],
  },
}))
vi.mock('@/components/item-selection-list/user-selection-drawer.vue', () => ({
  default: {
    name: 'UserSelectionDrawer',
    template: '<div class="stub-UserSelectionDrawer" />',
    props: ['type', 'groupId', 'multiple', 'perPage', 'hiddenOptionsKeys'],
    emits: ['trigger', 'submit'],
  },
}))

import BaseTechnicianPicker from '../_base-technician-picker.vue'

const mountComponent = (opts = {}) =>
  shallowMount(BaseTechnicianPicker, {
    ...opts,
    props: {
      moduleName: 'request',
      ...(opts.props || {}),
    },
    global: {
      ...opts.global,
      stubs: {
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoTechnicianPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDropdownPicker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.exists()).toBe(true)
  })

  it('passes disabled prop', () => {
    const wrapper = mountComponent({ props: { disabled: true } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('disabled')).toBe('true')
  })

  it('passes multiple prop', () => {
    const wrapper = mountComponent({ props: { multiple: true } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('multiple')).toBe('true')
  })

  it('passes searchable attribute', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('searchable')).toBeDefined()
  })

  it('passes modelValue to picker', () => {
    const wrapper = mountComponent({ props: { modelValue: 1 } })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('model-value')).toBe('1')
  })

  it('passes is-large-data-set attribute', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('is-large-data-set')).toBeDefined()
  })

  it('emits update:modelValue on handleChange', async () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:model-value', 2)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('emits blur on handleChange', async () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    picker.vm.$emit('update:model-value', 2)
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  it('emits technicianSelected via handleSelected', async () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    const techData = { id: 1, name: 'Tech 1' }
    picker.vm.$emit('selected', techData)
    expect(wrapper.emitted('technicianSelected')).toBeTruthy()
    expect(wrapper.emitted('technicianSelected')[0]).toEqual([techData])
  })

  it('renders with groupId prop', () => {
    const wrapper = mountComponent({ props: { groupId: 10 } })
    expect(wrapper.exists()).toBe(true)
  })

  it('options filtered by groupId', () => {
    const wrapper = mountComponent({ props: { groupId: 10 } })
    const state = wrapper.vm.$.setupState
    // Tech 2 is in group 20, should be excluded
    const ids = state.options.map((o) => o.id)
    expect(ids).not.toContain(2)
  })

  it('options excludes hidden tenant when hideTenant', () => {
    const wrapper = mountComponent({ props: { hideTenant: true } })
    const state = wrapper.vm.$.setupState
    const ids = state.options.map((o) => o.id)
    expect(ids).not.toContain(2) // Tech 2 isTenant
  })

  it('options filters by excludeIds', () => {
    const wrapper = mountComponent({ props: { excludeIds: [1] } })
    const state = wrapper.vm.$.setupState
    const ids = state.options.map((o) => o.id)
    expect(ids).not.toContain(1)
  })

  it('options filters by includeIds', () => {
    const wrapper = mountComponent({ props: { includeIds: [2] } })
    const state = wrapper.vm.$.setupState
    const ids = state.options.map((o) => o.id)
    expect(ids).toContain(2)
    expect(ids).not.toContain(1)
  })

  it('mandatorySelection disables unassigned', () => {
    const wrapper = mountComponent({ props: { mandatorySelection: true } })
    const state = wrapper.vm.$.setupState
    const unassigned = state.options.find((o) => o.id === 0)
    expect(unassigned.disabled).toBe(true)
  })

  it('excludeBlockedTechnicians filters blocked', () => {
    const wrapper = mountComponent({ props: { excludeBlockedTechnicians: true } })
    const state = wrapper.vm.$.setupState
    const ids = state.options.map((o) => o.id)
    expect(ids).not.toContain(3) // blocked tech
  })

  it('avatarSize for large size is 30', () => {
    const wrapper = mountComponent({ props: { size: 'large' } })
    expect(wrapper.vm.$.setupState.avatarSize).toBe(30)
  })

  it('avatarSize for small size is 20', () => {
    const wrapper = mountComponent({ props: { size: 'small' } })
    expect(wrapper.vm.$.setupState.avatarSize).toBe(20)
  })

  it('avatarSize accepts numeric string', () => {
    const wrapper = mountComponent({ props: { size: '24' } })
    expect(wrapper.vm.$.setupState.avatarSize).toBe('24')
  })

  it('asInputComputed true for multiple', () => {
    const wrapper = mountComponent({ props: { multiple: true } })
    expect(wrapper.vm.$.setupState.asInputComputed).toBe(true)
  })

  it('asInputComputed uses asInput prop for non-multiple', () => {
    const wrapper = mountComponent({ props: { asInput: true } })
    expect(wrapper.vm.$.setupState.asInputComputed).toBe(true)
  })

  it('currentUser finds user by modelValue', () => {
    const wrapper = mountComponent({ props: { modelValue: 1 } })
    expect(wrapper.vm.$.setupState.currentUser).toBeDefined()
    expect(wrapper.vm.$.setupState.currentUser.id).toBe(1)
  })

  it('currentUser returns undefined when not found', () => {
    const wrapper = mountComponent({ props: { modelValue: 999 } })
    expect(wrapper.vm.$.setupState.currentUser).toBeUndefined()
  })

  it('handleChange multiple emits array of options', () => {
    const wrapper = mountComponent({ props: { multiple: true } })
    const state = wrapper.vm.$.setupState
    state.handleChange([1, 2])
    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([1, 2])
  })

  it('handleChange single emits the option', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleChange(1)
    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(1)
  })

  it('handleChange single emits 0 for undefined', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleChange(undefined)
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(0)
  })

  it('handleSelected emits selectedEvent', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handleSelected({ id: 5 })
    expect(wrapper.emitted('technicianSelected')[0][0]).toEqual({ id: 5 })
  })

  it('handleMouseEnter sets hovering state with modelValue', () => {
    const wrapper = mountComponent({ props: { modelValue: 1 } })
    const state = wrapper.vm.$.setupState
    state.handleMouseEnter()
    expect(state.isActiveHover).toBe(true)
    expect(state.isHovering).toBe(true)
  })

  it('handleMouseLeave resets hover state', () => {
    const wrapper = mountComponent({ props: { modelValue: 1 } })
    const state = wrapper.vm.$.setupState
    state.handleMouseEnter()
    state.handleMouseLeave()
    expect(state.isActiveHover).toBe(false)
    expect(state.isHovering).toBe(false)
  })

  it('handleFocus clicks target for focusEventBrodcast', () => {
    const wrapper = mountComponent({ props: { focusEventBrodcast: true } })
    const state = wrapper.vm.$.setupState
    const click = vi.fn()
    state.handleFocus({ target: { click } })
    expect(click).toHaveBeenCalled()
  })

  it('handleFocus skips when hovering', () => {
    const wrapper = mountComponent({ props: { focusEventBrodcast: true } })
    const state = wrapper.vm.$.setupState
    state.isHovering = true
    const click = vi.fn()
    state.handleFocus({ target: { click } })
    expect(click).not.toHaveBeenCalled()
  })

  it('handleKeyDown clicks triggerRef', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const click = vi.fn()
    state.triggerRef = { click, $el: null }
    Object.setPrototypeOf(state.triggerRef, HTMLElement.prototype)
    const event = new KeyboardEvent('keydown', { key: 'Enter' })
    state.handleKeyDown(event, 'triggerRef')
    expect(click).toHaveBeenCalled()
  })

  it('handleKeyDown skips when disabled', () => {
    const wrapper = mountComponent({ props: { disabled: true } })
    const state = wrapper.vm.$.setupState
    const click = vi.fn()
    state.triggerRef = { click }
    const event = new KeyboardEvent('keydown', { key: 'Enter' })
    state.handleKeyDown(event, 'triggerRef')
    expect(click).not.toHaveBeenCalled()
  })

  it('handleAddSelectedItem calls handleChange', () => {
    const wrapper = mountComponent({ props: { multiple: true } })
    const state = wrapper.vm.$.setupState
    state.handleAddSelectedItem([1, 2], [], vi.fn())
    // wait nextTick
    return flushPromises().then(() => {
      expect(wrapper.emitted('selected')).toBeTruthy()
    })
  })

  it('merges parent-provided hidden-options-keys (e.g. form-rule driven) with already-selected ids instead of one clobbering the other (regression)', () => {
    const wrapper = mountComponent({
      props: { multiple: true, modelValue: [1], hiddenOptionsKeys: [9] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.combinedHiddenOptionsKeys).toEqual(expect.arrayContaining([1, 9]))
    expect(state.combinedHiddenOptionsKeys).toHaveLength(2)
  })

  it('handleAddSelectedItem merges newly added technicians with the existing selection instead of overriding it', () => {
    const wrapper = mountComponent({ props: { multiple: true, modelValue: [1] } })
    const state = wrapper.vm.$.setupState
    state.handleAddSelectedItem([2], [{ id: 2 }], vi.fn())
    return flushPromises().then(() => {
      const updateEvents = wrapper.emitted('update:modelValue')
      expect(updateEvents).toBeTruthy()
      const lastEmittedValue = updateEvents[updateEvents.length - 1][0]
      expect(lastEmittedValue).toEqual(expect.arrayContaining([1, 2]))
      expect(lastEmittedValue).toHaveLength(2)
    })
  })

  it('handleAddSelectedItem de-duplicates ids when the same technician is added twice', () => {
    const wrapper = mountComponent({ props: { multiple: true, modelValue: [1] } })
    const state = wrapper.vm.$.setupState
    state.handleAddSelectedItem([1], [{ id: 1 }], vi.fn())
    return flushPromises().then(() => {
      const updateEvents = wrapper.emitted('update:modelValue')
      const lastEmittedValue = updateEvents[updateEvents.length - 1][0]
      expect(lastEmittedValue).toEqual([1])
    })
  })

  it('fetchMissingTechnicians calls getUsersApi', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    await state.fetchMissingTechnicians([99])
    expect(mockGetUsersApi).toHaveBeenCalled()
    expect(state.archivedOptions.length).toBe(1)
  })

  it('getActiveTechnicians sets loggedInTechnicians', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.getActiveTechnicians()
    await flushPromises()
    expect(state.loggedInTechnicians).toEqual({ 1: true })
  })

  it('renders with mandatorySelection prop', () => {
    const wrapper = mountComponent({ props: { mandatorySelection: true } })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with excludeIds prop', () => {
    const wrapper = mountComponent({ props: { excludeIds: [1] } })
    expect(wrapper.exists()).toBe(true)
  })

  it('passes overlay-class-name for wide picker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes('overlay-class-name')).toBe('picker-overlay wide-picker-overlay')
  })

  it('activeTechnicians prop updates loggedInTechnicians', async () => {
    const wrapper = mountComponent({ props: { activeTechnicians: { 5: true } } })
    await flushPromises()
    expect(wrapper.vm.$.setupState.loggedInTechnicians).toEqual({ 5: true })
  })
})
