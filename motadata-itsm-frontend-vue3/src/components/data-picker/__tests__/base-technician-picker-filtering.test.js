import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

// base-technician-picker.test.js covers rendering; the option filter chain,
// the group-change reset and the archived recovery are unreached — that is
// where nearly all the branching lives.

const stores = vi.hoisted(() => ({}))
const getUsersApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const getUsersPublicApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const getActiveTechniciansApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const loggedIn = vi.hoisted(() => ({ value: true }))
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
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
  default: { name: 'TechnicianAvailabilityStatus', template: '<div />' },
}))
vi.mock('@/components/item-selection-list/user-selection-drawer.vue', () => ({
  default: { name: 'UserSelectionDrawer', template: '<div />' },
}))

import TechnicianPicker from '../_base-technician-picker.vue'

const UNASSIGNED = { id: 0, key: 0, text: 'Unassigned', groups: [] }
const ALEX = { id: 1, key: 1, text: 'Alex', groups: [10], blocked: false, isSuperAdmin: false }
const SAM = { id: 2, key: 2, text: 'Sam', groups: [20], blocked: false, isSuperAdmin: false }
const BLOCKED = { id: 3, key: 3, text: 'Blocked', groups: [10], blocked: true, isSuperAdmin: false }
const TENANT = {
  id: 4,
  key: 4,
  text: 'Tenant',
  groups: [10],
  isTenant: true,
  blocked: false,
  isSuperAdmin: false,
}

const st = (w) => w.vm.$.setupState
const ids = (w) => st(w).options.map((o) => o.id)

const factory = async (props = {}, attrs = {}) => {
  const w = shallowMount(TechnicianPicker, { props, attrs })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  loggedIn.value = true
  getUsersApi.mockResolvedValue({ items: [] })
  getUsersPublicApi.mockResolvedValue({ items: [] })
  stores.tech.technicianOptions = [UNASSIGNED, ALEX, SAM, BLOCKED, TENANT]
})

describe('FlotoTechnicianPicker — filtering', () => {
  it('offers everyone by default', async () => {
    expect(ids(await factory())).toEqual([0, 1, 2, 3, 4])
  })

  it('narrows to a group, always keeping the unassigned entry', async () => {
    expect(ids(await factory({ groupId: 10 }))).toEqual([0, 1, 3, 4])
  })

  it('offers only the unassigned entry when a group has nobody', async () => {
    expect(ids(await factory({ groupId: 99 }))).toEqual([0])
  })

  it('drops tenants when asked', async () => {
    expect(ids(await factory({ hideTenant: true }))).not.toContain(4)
  })

  it('drops explicitly excluded technicians', async () => {
    expect(ids(await factory({ excludeIds: [1, 2] }))).toEqual([0, 3, 4])
  })

  it('narrows to an explicit include list', async () => {
    expect(ids(await factory({ includeIds: [1, 2] }))).toEqual([1, 2])
  })

  it('drops everyone when the include list is empty', async () => {
    expect(ids(await factory({ includeIds: [] }))).toEqual([])
  })

  it('drops blocked technicians when asked', async () => {
    expect(ids(await factory({ excludeBlockedTechnicians: true }))).not.toContain(3)
  })

  it('applies several filters together', async () => {
    const w = await factory({ groupId: 10, hideTenant: true, excludeIds: [3] })
    expect(ids(w)).toEqual([0, 1])
  })
})

describe('FlotoTechnicianPicker — the unassigned entry', () => {
  it('locks unassigned when a selection is mandatory', async () => {
    const w = await factory({ mandatorySelection: true })
    expect(st(w).options.find((o) => o.id === 0).disabled).toBe(true)
  })

  it('locks unassigned in multi-select unless explicitly kept', async () => {
    const w = await factory({ multiple: true })
    expect(st(w).options.find((o) => o.id === 0).disabled).toBe(true)
  })

  it('leaves unassigned choosable in multi-select when kept', async () => {
    const w = await factory({ multiple: true, keepUnassigned: true })
    expect(st(w).options.find((o) => o.id === 0).disabled).toBeUndefined()
  })

  it('leaves unassigned choosable in single-select by default', async () => {
    const w = await factory()
    expect(st(w).options.find((o) => o.id === 0).disabled).toBeUndefined()
  })

  it('leaves the real technicians choosable', async () => {
    const w = await factory({ mandatorySelection: true })
    expect(st(w).options.find((o) => o.id === 1).disabled).toBeUndefined()
  })
})

describe('FlotoTechnicianPicker — selection', () => {
  it('emits the chosen technician and the resolved option', async () => {
    const w = await factory()
    st(w).handleChange(1)
    expect(w.emitted('update:modelValue')[0]).toEqual([1])
    expect(w.emitted('selected')[0][0]).toMatchObject({ id: 1 })
    expect(w.emitted('blur')).toHaveLength(1)
  })

  // Clearing must send the unassigned sentinel, not undefined.
  it.each([[undefined], [null], ['']])(
    'sends the unassigned sentinel when cleared (%s)',
    async (v) => {
      const w = await factory()
      st(w).handleChange(v)
      expect(w.emitted('update:modelValue')[0]).toEqual([0])
    }
  )

  it('emits every resolved option in multi-select', async () => {
    const w = await factory({ multiple: true })
    st(w).handleChange([1, 2])
    expect(w.emitted('update:modelValue')[0]).toEqual([[1, 2]])
    expect(w.emitted('selected')[0][0].map((o) => o.id)).toEqual([1, 2])
  })

  it('merges a drawer selection into the existing one', async () => {
    const w = await factory({ multiple: true, modelValue: [1] })
    st(w).handleAddSelectedItem(null, [{ id: 2 }])
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([[1, 2]])
  })

  it('does not duplicate an already-selected technician', async () => {
    const w = await factory({ multiple: true, modelValue: [1] })
    st(w).handleAddSelectedItem(null, [{ id: 1 }, { id: 2 }])
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([[1, 2]])
  })

  it('takes the plain value in single-select', async () => {
    const w = await factory()
    st(w).handleAddSelectedItem(2, [{ id: 9 }])
    await nextTick()
    expect(w.emitted('update:modelValue')[0]).toEqual([2])
  })

  it('names the chosen technician for the parent', async () => {
    const w = await factory()
    st(w).handleSelected({ id: 1 })
    expect(w.emitted('technicianSelected')[0]).toEqual([{ id: 1 }])
  })
})

describe('FlotoTechnicianPicker — hiding already-selected options', () => {
  it('hides the current multi-selection from the drawer', async () => {
    const w = await factory({ multiple: true, modelValue: [1, 2] })
    expect(st(w).combinedHiddenOptionsKeys).toEqual([1, 2])
  })

  // A caller can hide unrelated options too; neither binding may clobber the other.
  it('merges caller-supplied hidden ids with the selection', async () => {
    const w = await factory({ multiple: true, modelValue: [1] }, { hiddenOptionsKeys: [9] })
    expect(st(w).combinedHiddenOptionsKeys).toEqual([1, 9])
  })

  it('accepts the kebab-case form of that attribute', async () => {
    const w = await factory({ multiple: true, modelValue: [1] }, { 'hidden-options-keys': [9] })
    expect(st(w).combinedHiddenOptionsKeys).toEqual([1, 9])
  })

  it('de-duplicates across both sources', async () => {
    const w = await factory({ multiple: true, modelValue: [1] }, { hiddenOptionsKeys: [1, 9] })
    expect(st(w).combinedHiddenOptionsKeys).toEqual([1, 9])
  })

  it('hides the assigned technician from a single-select picker drawer', async () => {
    const w = await factory({ modelValue: 1 })
    expect(st(w).combinedHiddenOptionsKeys).toEqual([1])
  })

  it('hides nothing from a single-select picker that is unassigned', async () => {
    const w = await factory({ modelValue: 0 })
    expect(st(w).combinedHiddenOptionsKeys).toEqual([])
  })

  // Bug 51306: these keys become a long `not_in` filter; a workflow token like 'any'
  // made the server reject the drawer search ("Error While Fetching Data").
  it("drops workflow's 'any' option (passed as a single object) from the drawer's excluded ids", async () => {
    const w = await factory(
      { modelValue: 'any' },
      { 'additional-options': { key: 'any', id: 'any', text: 'Any' } }
    )
    expect(st(w).combinedHiddenOptionsKeys).toEqual([])
  })

  it('drops every additional-option key but keeps real ids', async () => {
    const w = await factory(
      { multiple: true, modelValue: [1, 'any', 2] },
      {
        'additional-options': [
          { key: 'any', text: 'Any' },
          { id: 'none', text: 'None' },
        ],
        hiddenOptionsKeys: ['none', 9],
      }
    )
    expect(st(w).combinedHiddenOptionsKeys).toEqual([1, 2, 9])
  })

  it('keeps real users passed as additional options (CXO) in the excluded ids', async () => {
    const w = await factory(
      { multiple: true, modelValue: [7], excludeIds: [8] },
      {
        'additional-options': [
          { key: 7, id: 7 },
          { key: 8, id: 8 },
        ],
      }
    )
    expect(st(w).combinedHiddenOptionsKeys).toEqual([7, 8])
  })

  it('merges exclude-ids with the selection and caller-hidden ids, de-duplicated', async () => {
    const w = await factory(
      { multiple: true, modelValue: [1], excludeIds: [1, 5] },
      { hiddenOptionsKeys: [9] }
    )
    expect(st(w).combinedHiddenOptionsKeys).toEqual([1, 5, 9])
  })

  it('keeps exclude-ids out of the dropdown options', async () => {
    const w = await factory({ multiple: true, excludeIds: [1] })
    expect(st(w).options.map((o) => o.id)).not.toContain(1)
  })
})

describe('FlotoTechnicianPicker — group changes', () => {
  it('clears a technician who is not in the new group', async () => {
    const w = await factory({ changeTechnicianOnGroupChange: true, modelValue: 1, groupId: 10 })
    await w.setProps({ groupId: 20 })
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)).toEqual([0])
  })

  it('keeps a technician who belongs to the new group', async () => {
    const w = await factory({ changeTechnicianOnGroupChange: true, modelValue: 2, groupId: 10 })
    await w.setProps({ groupId: 20 })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('leaves the selection alone when the behaviour is off', async () => {
    const w = await factory({ modelValue: 1, groupId: 10 })
    await w.setProps({ groupId: 20 })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  it('leaves an unassigned selection alone', async () => {
    const w = await factory({ changeTechnicianOnGroupChange: true, modelValue: 0, groupId: 10 })
    await w.setProps({ groupId: 20 })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })

  // A hidden group field reports undefined; that must not wipe the technician.
  it.each([[undefined], [null], [0]])('does not reset when the group becomes %s', async (g) => {
    const w = await factory({ changeTechnicianOnGroupChange: true, modelValue: 1, groupId: 10 })
    await w.setProps({ groupId: g })
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeUndefined()
  })
})

describe('FlotoTechnicianPicker — recovering an archived technician', () => {
  it('fetches a technician the store does not have', async () => {
    getUsersApi.mockResolvedValue({ items: [{ id: 99, text: 'Gone', archived: true }] })
    const w = await factory()
    await st(w).fetchMissingTechnicians([99])
    expect(st(w).archivedOptions[0]).toMatchObject({ id: 99, archived: true, disabled: true })
  })

  it('queries by the missing ids, asking for archived records', async () => {
    const w = await factory()
    await st(w).fetchMissingTechnicians([99])
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
    expect(getUsersApi.mock.calls[0][5]).toEqual({ archived: true })
  })

  // Bug 51306: 'any' was sent as `id in ['any']` to requester/search/byqual on mount.
  it("does not look up workflow's 'any' option as a missing technician on mount", async () => {
    await factory(
      { modelValue: 'any' },
      { 'additional-options': { key: 'any', id: 'any', text: 'Any' } }
    )
    expect(getUsersApi).not.toHaveBeenCalled()
  })

  it('still looks up the real missing ids alongside an additional option', async () => {
    await factory(
      { multiple: true, modelValue: ['any', 99] },
      { 'additional-options': [{ key: 'any', text: 'Any' }] }
    )
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [99], 'long', 'db')
  })

  it('uses the public endpoint when nobody is signed in', async () => {
    loggedIn.value = false
    const w = await factory()
    await st(w).fetchMissingTechnicians([99])
    expect(getUsersPublicApi).toHaveBeenCalled()
    expect(getUsersApi).not.toHaveBeenCalled()
  })

  it('defaults every load indicator to low', async () => {
    getUsersApi.mockResolvedValue({ items: [{ id: 99 }] })
    const w = await factory()
    await st(w).fetchMissingTechnicians([99])
    expect(st(w).archivedOptions[0]).toMatchObject({
      requestloadIndicator: 'low',
      problemLoadIndicator: 'low',
      changeLoadIndicator: 'low',
      releaseLoadIndicator: 'low',
    })
  })

  it('keeps a supplied load indicator', async () => {
    getUsersApi.mockResolvedValue({ items: [{ id: 99, loadIndicator: 'high' }] })
    const w = await factory()
    await st(w).fetchMissingTechnicians([99])
    expect(st(w).archivedOptions[0].requestloadIndicator).toBe('high')
  })

  it('recovers nothing from an empty response', async () => {
    getUsersApi.mockResolvedValue({})
    const w = await factory()
    await st(w).fetchMissingTechnicians([99])
    expect(st(w).archivedOptions).toEqual([])
  })

  it('offers recovered technicians alongside the store ones', async () => {
    getUsersApi.mockResolvedValue({ items: [{ id: 99 }] })
    const w = await factory()
    await st(w).fetchMissingTechnicians([99])
    await nextTick()
    expect(ids(w)).toContain(99)
  })

  // The blocked filter returns early, before archived options are appended.
  it('does not offer recovered technicians when blocked ones are excluded', async () => {
    getUsersApi.mockResolvedValue({ items: [{ id: 99 }] })
    const w = await factory({ excludeBlockedTechnicians: true })
    await st(w).fetchMissingTechnicians([99])
    await nextTick()
    expect(ids(w)).not.toContain(99)
  })
})

describe('FlotoTechnicianPicker — presentation', () => {
  it.each([
    ['small', 20],
    ['large', 30],
    ['24', '24'],
  ])('sizes the avatar for %s', async (size, expected) => {
    expect(st(await factory({ size })).avatarSize).toBe(expected)
  })

  it('always renders as an input in multi-select', async () => {
    expect(st(await factory({ multiple: true, asInput: false })).asInputComputed).toBe(true)
  })

  it('follows the asInput prop in single-select', async () => {
    expect(st(await factory({ asInput: false })).asInputComputed).toBe(false)
    expect(st(await factory({ asInput: true })).asInputComputed).toBe(true)
  })

  it('resolves the currently selected technician', async () => {
    expect(st(await factory({ modelValue: 1 })).currentUser).toMatchObject({ id: 1 })
  })

  it('resolves a numeric id given as a string', async () => {
    expect(st(await factory({ modelValue: '1' })).currentUser).toMatchObject({ id: 1 })
  })

  it('resolves nobody when nothing is selected', async () => {
    expect(st(await factory()).currentUser).toBeUndefined()
  })

  it('tracks hover only while a technician is selected', async () => {
    const w = await factory({ modelValue: 1 })
    st(w).handleMouseEnter()
    expect(st(w).isActiveHover).toBe(true)
    st(w).handleMouseLeave()
    expect(st(w).isActiveHover).toBe(false)
  })

  it('does not flag active hover with nothing selected', async () => {
    const w = await factory()
    st(w).handleMouseEnter()
    expect(st(w).isHovering).toBe(true)
    expect(st(w).isActiveHover).toBe(false)
  })

  it('loads the active technician list on demand', async () => {
    getActiveTechniciansApi.mockResolvedValue({ 1: true })
    const w = await factory()
    st(w).getActiveTechnicians()
    await flushPromises()
    expect(st(w).loggedInTechnicians).toEqual({ 1: true })
  })
})

describe('FlotoTechnicianPicker — keyboard and focus', () => {
  it('opens the picker from the keyboard', async () => {
    const w = await factory()
    const click = vi.fn()
    st(w).triggerRef = { click, ...Object.create(HTMLElement.prototype) }
    const el = document.createElement('div')
    el.click = click
    st(w).triggerRef = el
    st(w).handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }), 'triggerRef')
    expect(click).toHaveBeenCalled()
  })

  it('ignores the keyboard while disabled', async () => {
    const w = await factory({ disabled: true })
    const el = document.createElement('div')
    el.click = vi.fn()
    st(w).triggerRef = el
    st(w).handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }), 'triggerRef')
    expect(el.click).not.toHaveBeenCalled()
  })

  it('ignores a non-keyboard event', async () => {
    const w = await factory()
    const el = document.createElement('div')
    el.click = vi.fn()
    st(w).triggerRef = el
    st(w).handleKeyDown(new MouseEvent('click'), 'triggerRef')
    expect(el.click).not.toHaveBeenCalled()
  })

  it('reaches through a component ref to its element', async () => {
    const w = await factory()
    const click = vi.fn()
    st(w).inputRef = { $el: { click } }
    st(w).handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }), 'inputRef')
    expect(click).toHaveBeenCalled()
  })

  it('opens on focus when the caller asks for it', async () => {
    const w = await factory({ focusEventBrodcast: true })
    const target = { click: vi.fn() }
    st(w).handleFocus({ target })
    expect(target.click).toHaveBeenCalled()
  })

  it('ignores focus when the caller did not ask', async () => {
    const w = await factory()
    const target = { click: vi.fn() }
    st(w).handleFocus({ target })
    expect(target.click).not.toHaveBeenCalled()
  })

  // Hovering means the pointer is already there; re-clicking would reopen it.
  it('ignores focus while the pointer is over the field', async () => {
    const w = await factory({ focusEventBrodcast: true })
    st(w).handleMouseEnter()
    const target = { click: vi.fn() }
    st(w).handleFocus({ target })
    expect(target.click).not.toHaveBeenCalled()
  })
})
