import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// base-user-group-picker.test.js covers prop pass-through, handleChange and
// the mandatory lock. This file covers what it does not: the suggested-group
// path, the tint, and recovering a group the store no longer has.

const state = vi.hoisted(() => ({ groups: null, theme: null }))
const getGroupListApi = vi.hoisted(() => vi.fn().mockResolvedValue({ items: [] }))
const buildFlat = vi.hoisted(() => vi.fn((q) => ({ flat: q })))
const buildRel = vi.hoisted(() => vi.fn((...a) => ({ rel: a })))
const getTagStyleFromColor = vi.hoisted(() => vi.fn((c, t) => ({ color: c, theme: t })))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/preference', async () => {
  const { ref } = await import('vue')
  state.theme = ref('light')
  return { usePreferenceComputed: () => ({ theme: state.theme }) }
})
vi.mock('@/state/user-group', async () => {
  const { ref } = await import('vue')
  state.groups = ref([])
  return { useUserGroupComputed: () => ({ userGroupsOptions: state.groups }) }
})
vi.mock('@/utils/color', () => ({ getTagStyleFromColor }))
vi.mock('@/modules/user-groups/user-groups-api', () => ({ getGroupListApi }))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: buildFlat,
  buildRelationalQualificationStructure: buildRel,
}))

import UserGroupPicker from '../_base-user-group-picker.vue'

const UNASSIGNED = { key: 0, text: 'Unassigned' }
const NETWORK = { key: 1, text: 'Network' }
const DESK = { key: 2, text: 'Service Desk' }

const st = (w) => w.vm.$.setupState

const factory = async (props = {}, attrs = {}) => {
  const w = shallowMount(UserGroupPicker, { props, attrs })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  getGroupListApi.mockResolvedValue({ items: [] })
  state.groups.value = [UNASSIGNED, NETWORK, DESK]
  state.theme.value = 'light'
})

describe('FlotoUserGroupPicker — suggested group', () => {
  it('resolves a suggestion when nothing is chosen yet', async () => {
    expect(st(await factory({ suggestedValue: 1 })).suggestedItem).toMatchObject({ key: 1 })
  })

  it('drops the suggestion once the user has chosen', async () => {
    expect(st(await factory({ suggestedValue: 1, modelValue: 2 })).suggestedItem).toBeNull()
  })

  it('resolves nothing without a suggestion', async () => {
    expect(st(await factory()).suggestedItem).toBeNull()
  })

  it('resolves nothing for a suggestion that is not on offer', async () => {
    expect(st(await factory({ suggestedValue: 99 })).suggestedItem).toBeUndefined()
  })

  it('tints the field while a suggestion is showing', async () => {
    const w = await factory({ suggestedValue: 1 })
    expect(st(w).currentStyle).toEqual({ color: '#89c53b', theme: 'light' })
    expect(getTagStyleFromColor).toHaveBeenCalledWith('#89c53b', 'light')
  })

  it('follows the active theme for that tint', async () => {
    state.theme.value = 'dark'
    const w = await factory({ suggestedValue: 1 })
    expect(st(w).currentStyle).toEqual({ color: '#89c53b', theme: 'dark' })
  })

  it('applies no tint when there is no suggestion', async () => {
    expect(st(await factory()).currentStyle).toEqual({})
  })

  it('accepts the suggestion and closes the dropdown', async () => {
    const w = await factory({ suggestedValue: 1 })
    const hide = vi.fn()
    st(w).dropdownRef = { hide }
    st(w).handleSuggestedItemSelect()
    expect(w.emitted('update:model-value')[0]).toEqual([1])
    expect(w.emitted('blur')).toHaveLength(1)
    expect(hide).toHaveBeenCalled()
  })

  it('accepts the suggestion even before the dropdown has mounted', async () => {
    const w = await factory({ suggestedValue: 1 })
    st(w).dropdownRef = null
    expect(() => st(w).handleSuggestedItemSelect()).not.toThrow()
    expect(w.emitted('update:model-value')[0]).toEqual([1])
  })
})

describe('FlotoUserGroupPicker — clearing', () => {
  // Clearing must send the unassigned sentinel or the server keeps the old value.
  it.each([
    [undefined, 'cleared'],
    [null, 'nulled'],
    ['', 'emptied'],
  ])('sends the unassigned sentinel when %s (%s)', async (value) => {
    const w = await factory()
    st(w).handleChange(value)
    expect(w.emitted('update:model-value')[0]).toEqual([0])
  })

  it('passes a multi-selection through unchanged', async () => {
    const w = await factory({ multiple: true })
    st(w).handleChange([1, 2])
    expect(w.emitted('update:model-value')[0]).toEqual([[1, 2]])
  })
})

describe('FlotoUserGroupPicker — recovering a group the store lacks', () => {
  it('fetches the missing group so the field is not blank', async () => {
    getGroupListApi.mockResolvedValue({ items: [{ id: 9, name: 'Retired', archived: true }] })
    const w = await factory({ modelValue: 9 })
    expect(getGroupListApi).toHaveBeenCalled()
    expect(st(w).archivedOptions[0]).toMatchObject({ key: 9, archived: true })
  })

  it('marks a recovered group as deleted in its label', async () => {
    getGroupListApi.mockResolvedValue({ items: [{ id: 9, name: 'Retired', archived: true }] })
    const w = await factory({ modelValue: 9 })
    expect(st(w).archivedOptions[0].text).toContain('deleted')
  })

  it('locks a recovered group so it cannot be re-chosen', async () => {
    getGroupListApi.mockResolvedValue({ items: [{ id: 9, archived: true }] })
    const w = await factory({ modelValue: 9 })
    expect(st(w).archivedOptions[0].disabled).toBe(true)
  })

  it('does not label a merely disabled group as deleted', async () => {
    getGroupListApi.mockResolvedValue({ items: [{ id: 9, name: 'Locked', disabled: true }] })
    const w = await factory({ modelValue: 9 })
    expect(st(w).archivedOptions[0].text).not.toContain('deleted')
    expect(st(w).archivedOptions[0].disabled).toBe(true)
  })

  it('appends recovered groups to the offered options', async () => {
    getGroupListApi.mockResolvedValue({ items: [{ id: 9, name: 'Retired', archived: true }] })
    const w = await factory({ modelValue: 9 })
    expect(st(w).options.map((o) => o.key)).toContain(9)
  })

  it('queries only the missing ids, asking for archived records', async () => {
    await factory({ modelValue: 9 })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [9], 'long', 'db')
    expect(getGroupListApi.mock.calls[0][1]).toEqual({ archived: true })
  })

  it('does not query for a group the store already has', async () => {
    await factory({ modelValue: 1 })
    expect(getGroupListApi).not.toHaveBeenCalled()
  })

  it('does not query when nothing is selected', async () => {
    await factory()
    expect(getGroupListApi).not.toHaveBeenCalled()
  })

  it('queries only for the missing ones in a multi-selection', async () => {
    await factory({ modelValue: [1, 9], multiple: true })
    expect(buildRel).toHaveBeenCalledWith('id', 'in', [9], 'long', 'db')
  })

  it('counts caller-supplied options as available', async () => {
    await factory({ modelValue: 9 }, { 'additional-options': [{ key: 9, text: 'Extra' }] })
    expect(getGroupListApi).not.toHaveBeenCalled()
  })

  it('accepts caller options keyed by id as well as key', async () => {
    await factory({ modelValue: 9 }, { 'additional-options': [{ id: 9 }] })
    expect(getGroupListApi).not.toHaveBeenCalled()
  })

  it('recovers nothing when the lookup comes back empty', async () => {
    getGroupListApi.mockResolvedValue({})
    const w = await factory({ modelValue: 9 })
    expect(st(w).archivedOptions).toEqual([])
  })
})

// The global FlotoDropdownPicker / MTooltip stubs render only their default
// slot, so the trigger chip and the suggested-group row above the menu never
// render at all.
const FlotoDropdownPicker = {
  name: 'FlotoDropdownPicker',
  props: {
    modelValue: null,
    options: null,
    disabled: Boolean,
    size: String,
    multiple: Boolean,
    asInput: Boolean,
    searchable: Boolean,
    isLargeDataSet: Boolean,
  },
  emits: ['update:model-value', 'selected'],
  setup(_, { expose }) {
    expose({ hide: vi.fn() })
  },
  template:
    '<div class="dropdown"><slot name="trigger" :toggle="1" /><slot name="suggested-item" /></div>',
}

const MTooltip = {
  name: 'MTooltip',
  template: '<div class="tip"><slot name="trigger" /><slot /></div>',
}

const rendered = async (props = {}, slots = {}) => {
  const w = shallowMount(UserGroupPicker, {
    props,
    slots,
    global: { stubs: { FlotoDropdownPicker, MTooltip } },
  })
  await flushPromises()
  return w
}

describe('FlotoUserGroupPicker — what the trigger shows', () => {
  it('shows the suggested group as a chip', async () => {
    const w = await rendered({ suggestedValue: 1, asInput: false })
    expect(w.find('.stub-MTag').exists()).toBe(true)
    expect(w.text()).toContain('Network')
  })

  it('explains the chip in a tooltip', async () => {
    const w = await rendered({ suggestedValue: 1, asInput: false })
    expect(w.text()).toContain('suggested_value')
  })

  it('shows no chip in an input-style trigger', async () => {
    const w = await rendered({ suggestedValue: 1, asInput: true })
    expect(w.find('.stub-MTag').exists()).toBe(false)
  })

  it('shows no chip once the user has chosen', async () => {
    const w = await rendered({ suggestedValue: 1, modelValue: 2, asInput: false })
    expect(w.find('.stub-MTag').exists()).toBe(false)
  })

  it('shows no chip when there is nothing to suggest', async () => {
    const w = await rendered({ asInput: false })
    expect(w.find('.stub-MTag').exists()).toBe(false)
  })

  it('lets the caller replace the trigger entirely', async () => {
    const w = await rendered(
      { suggestedValue: 1, asInput: false },
      { trigger: '<b class="own" />' }
    )
    expect(w.find('.own').exists()).toBe(true)
    expect(w.find('.stub-MTag').exists()).toBe(false)
  })
})

describe('FlotoUserGroupPicker — the suggested row above the menu', () => {
  it('offers the suggested group', async () => {
    const w = await rendered({ suggestedValue: 1 })
    expect(w.text()).toContain('suggested_value_label')
    expect(w.text()).toContain('Network')
  })

  it('is absent once the user has chosen', async () => {
    const w = await rendered({ suggestedValue: 1, modelValue: 2 })
    expect(w.text()).not.toContain('suggested_value_label')
  })

  it('is absent when there is nothing to suggest', async () => {
    const w = await rendered()
    expect(w.text()).not.toContain('suggested_value_label')
  })

  it('takes the suggestion when clicked', async () => {
    const w = await rendered({ suggestedValue: 1 })
    await w.find('.cursor-pointer').trigger('click')
    expect(w.emitted('update:model-value').at(-1)).toEqual([1])
    expect(st(w).dropdownRef.hide).toHaveBeenCalled()
  })
})
