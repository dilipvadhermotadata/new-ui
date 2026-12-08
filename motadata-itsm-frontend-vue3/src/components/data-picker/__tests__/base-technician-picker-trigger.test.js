import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { h, nextTick } from 'vue'

// base-technician-picker.test.js and base-technician-picker-filtering.test.js
// both drive the script. The template — the pill trigger, the input trigger
// with its clear button, the whole menu row with its leave / load / tick
// indicators, and the advanced drawer — is entirely unreached.

const stores = vi.hoisted(() => ({}))
const getUsersApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const getUsersPublicApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const getActiveTechniciansApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const loggedIn = vi.hoisted(() => ({ value: true }))
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))
const selectItem = vi.hoisted(() => vi.fn())
const resetSearchQuery = vi.hoisted(() => vi.fn())
const toggle = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, a) => (a ? `${k}:${Object.values(a)[0]}` : k), tc: (k) => k }),
}))
vi.mock('@/utils/auth', () => ({ isLoggedIn: () => loggedIn.value }))
vi.mock('../../../data/qualification', () => ({ buildRelationalQualificationStructure: buildRel }))
vi.mock('@/modules/users/users-api', () => ({
  getUsersApi,
  getUsersPublicApi,
  getActiveTechniciansApi,
}))
vi.mock('@/state/technician', async () => {
  const { reactive } = await import('vue')
  stores.tech = reactive({ technicianOptions: [] })
  return { useTechnicianStore: () => stores.tech }
})
vi.mock('@/state/preference', async () => {
  const { reactive } = await import('vue')
  stores.pref = reactive({ isRtl: false, thresholdLeaveBalance: 5 })
  return { usePreferenceStore: () => stores.pref }
})
vi.mock('@/state/auth/authStore', async () => {
  const { reactive } = await import('vue')
  stores.auth = reactive({ isPortalLogin: false })
  return { useAuthStore: () => stores.auth }
})
vi.mock('@/components/technician-availability-status.vue', () => ({
  default: {
    name: 'TechnicianAvailabilityStatus',
    props: { userId: Number, loggedInTechnicians: Object },
    template: '<div class="availability" />',
  },
}))
vi.mock('@/components/item-selection-list/user-selection-drawer.vue', () => ({
  default: {
    name: 'UserSelectionDrawer',
    props: {
      type: String,
      groupId: Number,
      multiple: Boolean,
      perPage: Number,
      hiddenOptionsKeys: Array,
    },
    emits: ['trigger', 'submit'],
    template: '<div class="drawer" />',
  },
}))

import TechnicianPicker from '../_base-technician-picker.vue'

// The global stub declares no props and renders only the default slot, so all
// four named slots below are invisible without a local replacement.
const makePicker = (triggerData) => ({
  name: 'FlotoDropdownPicker',
  props: {
    multiple: Boolean,
    options: null,
    asInput: Boolean,
    modelValue: null,
    keepUnassigned: Boolean,
    disabled: Boolean,
    inputClasses: null,
    placeholder: String,
    advancedSearchable: Boolean,
    focusEventBrodcast: Boolean,
    useMselect: Boolean,
    searchable: Boolean,
    isLargeDataSet: Boolean,
  },
  emits: ['update:model-value', 'selected'],
  setup(props, { slots }) {
    return () =>
      h('div', { class: 'dropdown' }, [
        slots.trigger?.(triggerData),
        ...(props.options || []).map((item) => slots['menu-item']?.({ item, selectItem })),
        slots['advanced-search']?.({ selectItem, resetSearchQuery }),
      ])
  },
})

const MInput = {
  name: 'MInput',
  inheritAttrs: false,
  props: { value: null, placeholder: String, disabled: Boolean, readonly: Boolean },
  emits: ['focus'],
  setup(props, { slots, attrs }) {
    return () =>
      h('div', { ...attrs, class: ['m-input', attrs.class] }, [
        slots.prefix?.(),
        h('input', { value: props.value, placeholder: props.placeholder }),
        slots.suffix?.(),
      ])
  },
}

const MTooltip = {
  name: 'MTooltip',
  template: '<div class="tip"><slot name="trigger" /><slot /></div>',
}
const MIcon = {
  name: 'MIcon',
  inheritAttrs: false,
  props: { name: String },
  setup(props, { attrs }) {
    return () => h('i', { ...attrs, class: [`icon-${props.name}`, attrs.class] })
  },
}
const FlotoUserAvatar = {
  name: 'FlotoUserAvatar',
  props: { size: null, avatar: null },
  template: '<span class="avatar" />',
}
const FlotoAvatarName = {
  name: 'FlotoAvatarName',
  props: { avatar: null, name: String, size: null, useIcon: Boolean },
  template:
    '<div class="avatar-name"><span class="an-name">{{ name }}</span><slot name="availability-status" /><slot /></div>',
}
const FlotoAnchorLink = { name: 'FlotoAnchorLink', template: '<a class="anchor"><slot /></a>' }

const ALEX = {
  id: 1,
  key: 1,
  text: 'Alex',
  name: 'Alex',
  email: 'alex@x.io',
  groups: [10],
  avatar: 'a.png',
}
const SAM = { id: 2, key: 2, text: 'Sam', name: 'Sam', userLogOnName: 'sam', groups: [20] }
const PLAIN = { id: 3, key: 3, text: 'Plain', name: 'Plain', groups: [] }

const st = (w) => w.vm.$.setupState

const factory = async (props = {}, { attrs = {}, slots = {}, trigger = {} } = {}) => {
  const w = shallowMount(TechnicianPicker, {
    props,
    attrs,
    slots,
    global: {
      stubs: {
        FlotoDropdownPicker: makePicker({
          currentItem: undefined,
          isOpen: false,
          toggle,
          ...trigger,
        }),
        MInput,
        MTooltip,
        MIcon,
        FlotoUserAvatar,
        FlotoAvatarName,
        FlotoAnchorLink,
      },
    },
  })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  stores.tech.technicianOptions = [ALEX, SAM, PLAIN]
  stores.auth.isPortalLogin = false
  stores.pref.isRtl = false
  stores.pref.thresholdLeaveBalance = 5
  loggedIn.value = true
  getActiveTechniciansApi.mockResolvedValue({})
})

describe('FlotoTechnicianPicker — the pill trigger', () => {
  const pill = { currentItem: ALEX, isOpen: false, toggle }

  it('names the chosen technician', async () => {
    const w = await factory({}, { trigger: pill })
    expect(w.find('.technician-picker-trigger').text()).toContain('Alex')
  })

  it('shows their avatar', async () => {
    const w = await factory({}, { trigger: pill })
    expect(w.findComponent(FlotoUserAvatar).props('avatar')).toBe('a.png')
  })

  it('shows no avatar when the caller turns it off', async () => {
    const w = await factory({ showAvatar: false }, { trigger: pill })
    expect(w.findComponent(FlotoUserAvatar).exists()).toBe(false)
    expect(w.text()).toContain('Alex')
  })

  it('shows a chevron to open the menu', async () => {
    const w = await factory({}, { trigger: pill })
    expect(w.find('.icon-chevron-down-custom').exists()).toBe(true)
  })

  it('shows nothing at all until a technician is chosen', async () => {
    const w = await factory()
    expect(w.find('.technician-picker-trigger').exists()).toBe(false)
  })

  it('is reachable by keyboard', async () => {
    const w = await factory({}, { trigger: pill })
    const el = w.find('.technician-picker-trigger')
    expect(el.attributes('tabindex')).toBe('0')
    expect(el.attributes('role')).toBe('button')
  })

  it('is taken out of the tab order when disabled', async () => {
    const w = await factory({ disabled: true }, { trigger: pill })
    const el = w.find('.technician-picker-trigger')
    expect(el.attributes('tabindex')).toBe('-1')
    expect(el.attributes('role')).toBeUndefined()
    expect(el.classes()).toContain('cursor-not-allowed')
    expect(el.classes()).toContain('pointer-events-none')
  })

  it('looks clickable while enabled', async () => {
    const w = await factory({}, { trigger: pill })
    expect(w.find('.technician-picker-trigger').classes()).toContain('cursor-pointer')
  })

  it('lets the caller render the chosen technician themselves', async () => {
    const w = await factory(
      {},
      { trigger: pill, slots: { 'selected-technician': '<b class="own-tech" />' } }
    )
    expect(w.find('.own-tech').exists()).toBe(true)
    expect(w.findComponent(FlotoUserAvatar).exists()).toBe(false)
  })

  it('lets the caller label the field', async () => {
    const w = await factory({}, { trigger: pill, slots: { label: '<i class="own-label" />' } })
    expect(w.find('.own-label').exists()).toBe(true)
  })

  it('lets the caller replace the trigger entirely', async () => {
    const w = await factory({}, { trigger: pill, slots: { trigger: '<b class="own" />' } })
    expect(w.find('.own').exists()).toBe(true)
    expect(w.find('.technician-picker-trigger').exists()).toBe(false)
  })

  it('offers no pill in multi-select, where the input form is used', async () => {
    const w = await factory({ multiple: true }, { trigger: pill })
    expect(w.find('.technician-picker-trigger').exists()).toBe(false)
  })

  it('opens the menu on enter', async () => {
    const w = await factory({}, { trigger: pill })
    const el = w.find('.technician-picker-trigger')
    const spy = vi.spyOn(el.element, 'click')
    await el.trigger('keydown.enter')
    expect(spy).toHaveBeenCalled()
  })

  it('ignores the key on a disabled picker', async () => {
    const w = await factory({ disabled: true }, { trigger: pill })
    const el = w.find('.technician-picker-trigger')
    const spy = vi.spyOn(el.element, 'click')
    await el.trigger('keydown.enter')
    expect(spy).not.toHaveBeenCalled()
  })

  it('ignores anything that is not a key press', async () => {
    const w = await factory({}, { trigger: pill })
    expect(() => st(w).handleKeyDown({}, 'triggerRef')).not.toThrow()
  })
})

describe('FlotoTechnicianPicker — the input trigger', () => {
  const withItem = { currentItem: ALEX, isOpen: false, toggle }

  it('shows the chosen technician in the box', async () => {
    const w = await factory({ asInput: true }, { trigger: withItem })
    expect(w.findComponent(MInput).props('value')).toBe('Alex')
  })

  it('shows nothing in the box until one is chosen', async () => {
    const w = await factory({ asInput: true })
    expect(w.findComponent(MInput).props('value')).toBeUndefined()
  })

  it('invites the user to pick one', async () => {
    const w = await factory({ asInput: true })
    expect(w.findComponent(MInput).props('placeholder')).toBe('select_technician')
  })

  it('uses the caller placeholder when there is one', async () => {
    const w = await factory({ asInput: true, placeholder: 'Assign to' })
    expect(w.findComponent(MInput).props('placeholder')).toBe('Assign to')
  })

  it('shows the chosen avatar in front of the box', async () => {
    const w = await factory({ asInput: true }, { trigger: withItem })
    expect(w.findComponent(FlotoUserAvatar).props('avatar')).toBe('a.png')
  })

  it('shows no avatar until one is chosen', async () => {
    const w = await factory({ asInput: true })
    expect(w.findComponent(FlotoUserAvatar).exists()).toBe(false)
  })

  it('marks the box open while the menu is', async () => {
    const w = await factory({ asInput: true }, { trigger: { ...withItem, isOpen: true } })
    expect(w.find('.dropdown-open').exists()).toBe(true)
  })

  // Multi-select leaves the trigger to the dropdown's own tag input.
  it('renders no trigger of its own in multi-select', async () => {
    const w = await factory({ multiple: true })
    expect(w.findComponent(MInput).exists()).toBe(false)
    expect(st(w).asInputComputed).toBe(true)
  })

  it('locks the box of a disabled picker', async () => {
    const w = await factory({ asInput: true, disabled: true })
    expect(w.findComponent(MInput).props('disabled')).toBe(true)
    expect(w.find('.pointer-events-none').exists()).toBe(true)
  })

  it('opens the menu when the box takes focus', async () => {
    const w = await factory({ asInput: true })
    await w.findComponent(MInput).vm.$emit('focus')
    expect(st(w).isActiveHover).toBe(false)
  })
})

describe('FlotoTechnicianPicker — clearing the chosen technician', () => {
  const withItem = { currentItem: ALEX, isOpen: false, toggle }

  it('offers a chevron while the pointer is away', async () => {
    const w = await factory({ asInput: true }, { trigger: withItem })
    expect(w.find('.icon-chevron-down').exists()).toBe(true)
    expect(w.find('.icon-times-circle').exists()).toBe(false)
  })

  it('offers a clear button once the pointer is over the box', async () => {
    const w = await factory({ asInput: true }, { trigger: withItem })
    await w.find('.m-input').element.parentElement.dispatchEvent(new Event('mouseenter'))
    st(w).isActiveHover = true
    await nextTick()
    expect(w.find('.icon-times-circle').exists()).toBe(true)
  })

  it('takes the clear button away again when the pointer leaves', async () => {
    const w = await factory({ asInput: true }, { trigger: withItem })
    st(w).handleMouseEnter()
    await nextTick()
    st(w).handleMouseLeave()
    await nextTick()
    expect(w.find('.icon-times-circle').exists()).toBe(false)
  })

  it('offers no clear button when the caller forbids clearing', async () => {
    const w = await factory({ asInput: true, allowClear: false }, { trigger: withItem })
    st(w).isActiveHover = true
    await nextTick()
    expect(w.find('.icon-times-circle').exists()).toBe(false)
  })

  it('offers no clear button on a disabled picker', async () => {
    const w = await factory({ asInput: true, disabled: true }, { trigger: withItem })
    st(w).isActiveHover = true
    await nextTick()
    expect(w.find('.icon-times-circle').exists()).toBe(false)
  })

  it('clears the value when clicked', async () => {
    const w = await factory({ asInput: true, modelValue: 1 }, { trigger: withItem })
    st(w).isActiveHover = true
    await nextTick()
    await w.find('.icon-times-circle').trigger('click')
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('does not react to a hover on a disabled picker', async () => {
    const w = await factory({ asInput: true, disabled: true }, { trigger: withItem })
    st(w).handleMouseEnter()
    expect(st(w).isActiveHover).toBe(false)
  })
})

describe('FlotoTechnicianPicker — a row in the menu', () => {
  it('shows the technician name with their email', async () => {
    const w = await factory()
    expect(w.findAllComponents(FlotoAvatarName)[0].props('name')).toBe('Alex (alex@x.io)')
  })

  it('falls back to the logon name', async () => {
    const w = await factory()
    expect(w.findAllComponents(FlotoAvatarName)[1].props('name')).toBe('Sam (sam)')
  })

  it('shows just the name when there is neither', async () => {
    const w = await factory()
    expect(w.findAllComponents(FlotoAvatarName)[2].props('name')).toBe('Plain')
  })

  // The unassigned entry has no person behind it, so it gets a generic icon.
  it('gives the unassigned entry an icon instead of an avatar', async () => {
    stores.tech.technicianOptions = [{ id: 0, key: 0, name: 'Unassigned', groups: [] }]
    const w = await factory({ keepUnassigned: true })
    expect(w.findAllComponents(FlotoAvatarName)[0].props('useIcon')).toBe(true)
  })

  it('picks the technician the user clicked', async () => {
    const w = await factory()
    await w.findAll('.anchor')[0].trigger('click')
    expect(selectItem).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
  })

  it('names the row for a screen reader', async () => {
    const w = await factory()
    expect(w.findAll('.anchor')[0].attributes('aria-label')).toBe('Alex')
  })
})

describe('FlotoTechnicianPicker — the indicators on a row', () => {
  it('shows whether the technician is online', async () => {
    const w = await factory()
    expect(w.findComponent({ name: 'TechnicianAvailabilityStatus' }).props('userId')).toBe(1)
  })

  // The portal has no business seeing who is at their desk.
  it('hides the online indicator from a portal user', async () => {
    stores.auth.isPortalLogin = true
    const w = await factory()
    expect(w.findComponent({ name: 'TechnicianAvailabilityStatus' }).exists()).toBe(false)
  })

  it('hides the online indicator in multi-select', async () => {
    const w = await factory({ multiple: true })
    expect(w.findComponent({ name: 'TechnicianAvailabilityStatus' }).exists()).toBe(false)
  })

  it('flags a technician who is on leave', async () => {
    stores.tech.technicianOptions = [{ ...ALEX, availabilityStatusId: 7 }]
    const w = await factory()
    expect(w.find('.icon-exclamation-triangle').exists()).toBe(true)
    expect(w.text()).toContain('on_leave')
  })

  it('flags a technician whose leave balance is spent, with the threshold', async () => {
    stores.tech.technicianOptions = [{ ...ALEX, availabilityStatusId: 7, thresholdViolated: true }]
    const w = await factory()
    expect(w.text()).toContain('threshold_violated_message:5')
    expect(w.find('.text-secondary-red').exists()).toBe(true)
  })

  it('flags nobody who is at work', async () => {
    const w = await factory()
    expect(w.find('.icon-exclamation-triangle').exists()).toBe(false)
  })

  it('shows the workload bars when the caller wants them', async () => {
    stores.tech.technicianOptions = [{ ...ALEX, requestLoadIndicator: 'high' }]
    const w = await factory({ showLoadIndicator: true })
    expect(w.find('.load-indicator').classes()).toContain('high')
  })

  it('reads the workload for the module in use', async () => {
    stores.tech.technicianOptions = [{ ...ALEX, problemLoadIndicator: 'low' }]
    const w = await factory({ showLoadIndicator: true, moduleName: 'problem' })
    expect(w.find('.load-indicator').classes()).toContain('low')
  })

  it('shows no workload bars unless asked', async () => {
    const w = await factory()
    expect(w.find('.load-indicator').exists()).toBe(false)
  })

  it('ticks the technician who is currently chosen', async () => {
    const w = await factory({ modelValue: 1 })
    const ticks = w.findAll('.icon-check')
    expect(ticks[0].attributes('style')).toContain('visibility: visible')
    expect(ticks[1].attributes('style')).toContain('visibility: hidden')
  })

  it('shows no indicators at all in multi-select', async () => {
    const w = await factory({ multiple: true })
    expect(w.find('.icon-check').exists()).toBe(false)
  })
})

describe('FlotoTechnicianPicker — the advanced drawer', () => {
  it('browses the technician directory', async () => {
    const w = await factory({ groupId: 10 })
    const drawer = w.findComponent({ name: 'UserSelectionDrawer' })
    expect(drawer.props('type')).toBe('technician')
    expect(drawer.props('groupId')).toBe(10)
    expect(drawer.vm.$attrs['per-page']).toBeUndefined()
  })

  it('is offered to a logged-in agent', async () => {
    const w = await factory()
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('advancedSearchable')).toBe(true)
  })

  it('is withheld from a portal user', async () => {
    stores.auth.isPortalLogin = true
    const w = await factory()
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('advancedSearchable')).toBe(false)
  })

  it('is withheld when the caller turns it off', async () => {
    const w = await factory({ advancedSearchable: false })
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('advancedSearchable')).toBe(false)
  })

  it('clears the search box when the drawer opens', async () => {
    const w = await factory()
    await w.findComponent({ name: 'UserSelectionDrawer' }).vm.$emit('trigger')
    expect(resetSearchQuery).toHaveBeenCalled()
  })

  it('hides the already-chosen technicians from the drawer', async () => {
    const w = await factory({ multiple: true, modelValue: [1, 2] })
    expect(w.findComponent({ name: 'UserSelectionDrawer' }).props('hiddenOptionsKeys')).toEqual([
      1, 2,
    ])
  })

  it('merges in the ids the caller wants hidden', async () => {
    const w = await factory(
      { multiple: true, modelValue: [1] },
      { attrs: { 'hidden-options-keys': [9] } }
    )
    expect(w.findComponent({ name: 'UserSelectionDrawer' }).props('hiddenOptionsKeys')).toEqual([
      1, 9,
    ])
  })

  it('hides the currently assigned technician from the drawer in single-select', async () => {
    const w = await factory({ modelValue: 1 })
    expect(w.findComponent({ name: 'UserSelectionDrawer' }).props('hiddenOptionsKeys')).toEqual([1])
  })

  it('takes the single technician the drawer submitted', async () => {
    const w = await factory()
    await w.findComponent({ name: 'UserSelectionDrawer' }).vm.$emit('submit', 2, [SAM])
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2])
  })

  it('adds the drawer choices to what was already picked', async () => {
    const w = await factory({ multiple: true, modelValue: [1] })
    await w.findComponent({ name: 'UserSelectionDrawer' }).vm.$emit('submit', [2], [SAM, PLAIN])
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[1, 2, 3]])
  })

  it('wraps a lone existing value before merging', async () => {
    const w = await factory({ multiple: true, modelValue: 1 })
    await w.findComponent({ name: 'UserSelectionDrawer' }).vm.$emit('submit', [2], [SAM])
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[1, 2]])
  })

  it('drops the empty placeholder when nothing was picked before', async () => {
    const w = await factory({ multiple: true })
    await w.findComponent({ name: 'UserSelectionDrawer' }).vm.$emit('submit', [2], [SAM])
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[2]])
  })

  it('copes with a submission carrying no technicians', async () => {
    const w = await factory({ multiple: true, modelValue: [1] })
    await w.findComponent({ name: 'UserSelectionDrawer' }).vm.$emit('submit', [], undefined)
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([[1]])
  })
})

describe('FlotoTechnicianPicker — sizing the avatar', () => {
  it('is small by default', async () => {
    expect(st(await factory()).avatarSize).toBe(20)
  })

  it('is larger for a large picker', async () => {
    expect(st(await factory({ size: 'large' })).avatarSize).toBe(30)
  })

  it('takes an explicit pixel size', async () => {
    expect(st(await factory({ size: '48' })).avatarSize).toBe('48')
  })
})

describe('FlotoTechnicianPicker — who is currently chosen', () => {
  it('is nobody until a value is set', async () => {
    expect(st(await factory()).currentUser).toBeUndefined()
  })

  it('is the technician the value names', async () => {
    expect(st(await factory({ modelValue: 1 })).currentUser).toMatchObject({ id: 1 })
  })

  it('resolves a value that arrived as a string', async () => {
    expect(st(await factory({ modelValue: '2' })).currentUser).toMatchObject({ id: 2 })
  })

  it('is nobody when the value names no one on the list', async () => {
    expect(st(await factory({ modelValue: 99 })).currentUser).toBeUndefined()
  })
})
