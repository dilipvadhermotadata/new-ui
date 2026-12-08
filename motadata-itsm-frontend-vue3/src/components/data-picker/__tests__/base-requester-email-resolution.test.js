import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick, h } from 'vue'

// base-requester-email.test.js covers the shallow surface. The resolution
// chain — by id on initial load, by name after a change, the portal branch and
// the two form-rule bus handlers — plus the menu row, the hint and the
// advanced drawer are unreached.

const searchUserByEmailApi = vi.hoisted(() => vi.fn())
const getUserApi = vi.hoisted(() => vi.fn())
const apiGet = vi.hoisted(() => vi.fn())
const busOn = vi.hoisted(() => vi.fn())
const auth = vi.hoisted(() => ({ loggedIn: null, isPortalLogin: null }))
const pref = vi.hoisted(() => ({ modules: null }))
const portal = vi.hoisted(() => ({ onBehalf: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@utils/emitter', () => ({ default: { on: busOn, off: vi.fn() } }))
vi.mock('@/api', () => ({ default: { get: apiGet } }))
vi.mock('@/modules/users/users-api', () => ({ searchUserByEmailApi, getUserApi }))
vi.mock('@data/user', () => ({ transformUserForVuex: (d) => ({ ...d, transformed: true }) }))
// The real throttle would swallow every search after the first within 650ms.
vi.mock('lodash/throttle', () => ({ default: (fn) => fn }))
vi.mock('@/state/auth/helpers', async () => {
  const { ref } = await import('vue')
  auth.loggedIn = ref(true)
  auth.isPortalLogin = ref(false)
  return { useAuthComputed: () => auth }
})
vi.mock('@/state/preference', async () => {
  const { ref } = await import('vue')
  pref.modules = ref([])
  return { usePreferenceComputed: () => ({ myAllowedModules: pref.modules }) }
})
vi.mock('@/state/support-portal-config', async () => {
  const { ref } = await import('vue')
  portal.onBehalf = ref(false)
  return {
    useSupportPortalConfigComputed: () => ({
      allowRequesterToCreateIncidentBehalfOfOtherRequester: portal.onBehalf,
    }),
  }
})

import RequesterEmail from '../_base-requester-email.vue'

const selectItem = vi.fn()

const RequesterEmailSelector = {
  name: 'RequesterEmailSelector',
  props: {
    searchText: String,
    options: null,
    disabled: Boolean,
    autoFocus: Boolean,
    searchField: String,
    getPopupContainer: Function,
  },
  emits: ['show', 'change', 'select', 'blur'],
  setup(props, { slots, expose }) {
    expose({ hide: vi.fn() })
    return () =>
      h(
        'div',
        { class: 'selector' },
        (props.options || []).map((item) => slots['menu-item']?.({ item, selectItem }))
      )
  },
}

const UserSelectionDrawer = {
  name: 'UserSelectionDrawer',
  props: { type: String, filterData: null },
  emits: ['trigger', 'submit'],
  setup(_, { expose }) {
    expose({ open: vi.fn() })
    return () => h('div', { class: 'drawer' })
  },
}

const stubs = {
  RequesterEmailSelector,
  UserSelectionDrawer,
  UserCreateDrawer: {
    name: 'UserCreateDrawer',
    props: { name: null },
    template: '<div class="create-drawer" />',
  },
  FlotoAvatarName: {
    name: 'FlotoAvatarName',
    props: { avatar: null, name: String },
    template: '<div class="an">{{ name }}</div>',
  },
  FlotoAnchorLink: { name: 'FlotoAnchorLink', template: '<a class="anchor"><slot /></a>' },
  FlotoUserDrawer: {
    name: 'FlotoUserDrawer',
    props: { user: null },
    setup(_, { slots }) {
      const open = vi.fn()
      return () => h('div', { class: 'user-drawer' }, [slots.default?.({ open })])
    },
  },
}

const ALEX = { id: 1, name: 'Alex', email: 'alex@x.io' }
const SAM = { id: 2, name: 'Sam', userLogOnName: 'sam' }

const st = (w) => w.vm.$.setupState

const factory = async (props = {}, attrs = {}) => {
  const w = mount(RequesterEmail, { props, attrs, global: { stubs } })
  await flushPromises()
  return w
}

beforeEach(() => {
  vi.clearAllMocks()
  auth.loggedIn.value = true
  auth.isPortalLogin.value = false
  portal.onBehalf.value = false
  pref.modules.value = []
  searchUserByEmailApi.mockResolvedValue({ items: [], responseSearchTerm: '' })
  getUserApi.mockResolvedValue(null)
  apiGet.mockRejectedValue(new Error('not found'))
})

describe('FlotoRequesterEmail — how a requester is labelled', () => {
  it('shows the name with the email beside it', async () => {
    expect(st(await factory()).autoCompleteItemText(ALEX)).toBe('Alex (alex@x.io)')
  })

  it('falls back to the logon name', async () => {
    expect(st(await factory()).autoCompleteItemText(SAM)).toBe('Sam (sam)')
  })

  it('shows just the name when there is neither', async () => {
    expect(st(await factory()).autoCompleteItemText({ name: 'Plain' })).toBe('Plain ')
  })

  it('shows only the address in an email field', async () => {
    expect(st(await factory({ isEmail: true })).autoCompleteItemText(ALEX)).toBe('alex@x.io')
  })

  it('shows the full details when the caller asks for them', async () => {
    expect(st(await factory()).dropdownItemText(ALEX)).toBe('Alex (alex@x.io)')
  })

  it('falls back to the archived form of the name', async () => {
    const w = await factory()
    expect(st(w).dropdownItemText({ nameWithArchive: 'Gone (archived)', email: 'g@x.io' })).toBe(
      'Gone (archived) (g@x.io)'
    )
  })

  it('does not repeat an identifier that is the name', async () => {
    const w = await factory()
    expect(st(w).dropdownItemText({ name: 'alex@x.io', email: 'alex@x.io' })).toBe('alex@x.io')
  })

  it('shows the identifier alone when there is no name', async () => {
    expect(st(await factory()).dropdownItemText({ email: 'alex@x.io' })).toBe('alex@x.io')
  })

  it('shows nothing for an empty record', async () => {
    expect(st(await factory()).dropdownItemText({})).toBe('')
  })
})

describe('FlotoRequesterEmail — a row in the menu', () => {
  it('shows the short label by default', async () => {
    const w = await factory()
    st(w).requesters = [ALEX]
    await nextTick()
    expect(w.find('.an').text()).toBe('Alex (alex@x.io)')
  })

  it('shows the full label when the caller asks', async () => {
    const w = await factory({ showFullDetails: true })
    st(w).requesters = [SAM]
    await nextTick()
    expect(w.find('.an').text()).toBe('Sam (sam)')
  })

  it('picks the requester the user clicked', async () => {
    const w = await factory()
    st(w).requesters = [ALEX]
    await nextTick()
    await w.find('.an').element.parentElement.click()
    expect(selectItem).toHaveBeenCalledWith(ALEX)
  })
})

describe('FlotoRequesterEmail — the advanced drawer', () => {
  it('is offered to a logged-in agent', async () => {
    expect((await factory()).findComponent(UserSelectionDrawer).exists()).toBe(true)
  })

  it('is withheld from a portal user', async () => {
    auth.isPortalLogin.value = true
    expect((await factory()).findComponent(UserSelectionDrawer).exists()).toBe(false)
  })

  it('is withheld from a disabled field', async () => {
    expect((await factory({ disabled: true })).findComponent(UserSelectionDrawer).exists()).toBe(
      false
    )
  })

  it('is withheld when the caller turns it off', async () => {
    const w = await factory({ advancedSearchable: false })
    expect(w.findComponent(UserSelectionDrawer).exists()).toBe(false)
  })

  it('squares off the input against the drawer button', async () => {
    expect((await factory()).find('.requester-picker-selector').classes()).toContain('!border-r-0')
  })

  it('leaves the input rounded when there is no button', async () => {
    const w = await factory({ advancedSearchable: false })
    expect(w.find('.requester-picker-selector').classes()).not.toContain('!border-r-0')
  })

  it('carries the caller filter into the drawer', async () => {
    const w = await factory({ filterData: { key: 'departmentId', value: 3 } })
    expect(w.findComponent(UserSelectionDrawer).props('filterData')).toEqual({
      key: 'departmentId',
      value: 3,
    })
  })

  // The autocomplete has to close first or it fights the drawer for focus.
  it('closes the autocomplete before opening the drawer', async () => {
    vi.useFakeTimers()
    const w = await factory()
    await w.findComponent(UserSelectionDrawer).vm.$emit('trigger')
    expect(st(w).requesterEmailSelectorRef.hide).toHaveBeenCalled()
    expect(st(w).userSelectionDrawerRef.open).not.toHaveBeenCalled()
    vi.advanceTimersByTime(200)
    expect(st(w).userSelectionDrawerRef.open).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('takes the requester the drawer submitted', async () => {
    const w = await factory()
    await w.findComponent(UserSelectionDrawer).vm.$emit('submit', 1, [ALEX])
    expect(w.emitted('update:modelValue').at(-1)).toEqual([1])
    expect(w.emitted('requesterSelected').at(-1)).toEqual([expect.objectContaining({ id: 1 })])
  })

  it('copes with a submission carrying nobody', async () => {
    const w = await factory()
    await w.findComponent(UserSelectionDrawer).vm.$emit('submit', undefined, [])
    expect(w.emitted('blur').at(-1)).toEqual([''])
  })
})

describe('FlotoRequesterEmail — the hint under the field', () => {
  it('is absent unless the caller asks for it', async () => {
    const w = await factory({ modelValue: 'Nobody' })
    expect(w.find('.user-drawer').exists()).toBe(false)
    expect(w.text()).not.toContain('requester_will_be_created')
  })

  it('names the resolved requester', async () => {
    const w = await factory({ showHint: true })
    st(w).selectedRequester = ALEX
    await nextTick()
    expect(w.text()).toContain('requester_name')
    expect(w.find('.anchor').text()).toContain('Alex (alex@x.io)')
  })

  it('marks a requester who has been archived', async () => {
    const w = await factory({ showHint: true })
    st(w).selectedRequester = { ...ALEX, removed: true }
    await nextTick()
    expect(w.find('.anchor').text()).toContain('archived')
  })

  // A name that matches nobody becomes a new requester on submit.
  it('warns that an unknown name will become a new requester', async () => {
    const w = await factory({ showHint: true, modelValue: 'Nobody' })
    st(w).isBlured = true
    await nextTick()
    expect(w.text()).toContain('requester_will_be_created')
  })

  it('offers to create the requester to someone allowed to', async () => {
    pref.modules.value = ['request.can_create_requester']
    const w = await factory({ showHint: true, modelValue: 'Nobody' })
    st(w).isBlured = true
    await nextTick()
    expect(w.find('.create-drawer').exists()).toBe(true)
  })

  it('offers no create link to someone who may not', async () => {
    const w = await factory({ showHint: true, modelValue: 'Nobody' })
    st(w).isBlured = true
    await nextTick()
    expect(w.find('.create-drawer').exists()).toBe(false)
  })

  it('warns nothing until the field has been left', async () => {
    const w = await factory({ showHint: true, modelValue: 'Nobody' })
    st(w).isBlured = false
    await nextTick()
    expect(w.text()).not.toContain('requester_will_be_created')
  })
})

describe('FlotoRequesterEmail — where the dropdown is anchored', () => {
  it('hangs off the field so it scrolls with it', async () => {
    const w = await factory()
    const node = { parentElement: { tag: 'parent' } }
    expect(st(w).popupContainer(node)).toEqual({ tag: 'parent' })
  })

  it('falls back to the page when the field has no parent', async () => {
    expect(st(await factory()).popupContainer({})).toBe(document.body)
  })

  // MPopover drops the node argument, so the selector's own element stands in.
  it('falls back to the selector element when given no node', async () => {
    const w = await factory()
    const selectorEl = w.findComponent(RequesterEmailSelector).element
    expect(st(w).popupContainer()).toBe(selectorEl.parentElement)
  })

  it('defers to a container the caller supplies', async () => {
    const getPopupContainer = vi.fn(() => 'custom')
    const w = await factory({ getPopupContainer })
    expect(st(w).popupContainer({ parentElement: 'p' })).toBe('custom')
    expect(getPopupContainer).toHaveBeenCalled()
  })

  it('remembers what had focus when the menu opened', async () => {
    const w = await factory()
    await w.findComponent(RequesterEmailSelector).vm.$emit('show')
    expect(st(w).initialFocusedElement).toBe(document.activeElement)
  })
})

describe('FlotoRequesterEmail — searching', () => {
  // Search through the field like a user does: the searchText watcher calls handleSearch.
  const search = async (w, term) => {
    st(w).searchText = term
    await flushPromises()
  }

  it('looks up the typed name', async () => {
    const w = await factory()
    await search(w, 'ali')
    expect(searchUserByEmailApi).toHaveBeenCalledWith(false, {}, 'ali', false)
  })

  it('does not look up a single character', async () => {
    const w = await factory()
    await search(w, 'a')
    expect(searchUserByEmailApi).not.toHaveBeenCalled()
  })

  it('does not look up an empty term', async () => {
    const w = await factory()
    await search(w, '')
    expect(searchUserByEmailApi).not.toHaveBeenCalled()
  })

  it('does not look anything up for an anonymous visitor', async () => {
    auth.loggedIn.value = false
    const w = await factory()
    await search(w, 'ali')
    expect(searchUserByEmailApi).not.toHaveBeenCalled()
  })

  it('offers what came back', async () => {
    searchUserByEmailApi.mockResolvedValue({ items: [ALEX, SAM], responseSearchTerm: 'al' })
    const w = await factory()
    await search(w, 'al')
    expect(st(w).requesters.map((r) => r.id)).toEqual([1, 2])
  })

  // The user has typed on; showing the old answer would flash stale names.
  it('discards an answer for a term the user has moved past', async () => {
    let answer
    searchUserByEmailApi.mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const w = await factory()
    await search(w, 'ali')
    await search(w, '')
    answer({ items: [ALEX], responseSearchTerm: 'ali' })
    await flushPromises()
    expect(st(w).requesters).toEqual([])
    expect(st(w).loading).toBe(false)
  })

  it('drops requesters with no address in an email field', async () => {
    searchUserByEmailApi.mockResolvedValue({ items: [ALEX, SAM], responseSearchTerm: 'al' })
    const w = await factory({ isEmail: true })
    await search(w, 'al')
    expect(st(w).requesters.map((r) => r.id)).toEqual([1])
  })

  it('applies the caller filter', async () => {
    searchUserByEmailApi.mockResolvedValue({
      items: [
        { ...ALEX, departmentId: 3 },
        { ...SAM, departmentId: 9 },
      ],
      responseSearchTerm: 'al',
    })
    const w = await factory({ filterData: { key: 'departmentId', value: 3 } })
    await search(w, 'al')
    expect(st(w).requesters.map((r) => r.id)).toEqual([1])
  })

  it('ignores a filter with no key', async () => {
    searchUserByEmailApi.mockResolvedValue({ items: [ALEX, SAM], responseSearchTerm: 'al' })
    const w = await factory({ filterData: { value: 3 } })
    await search(w, 'al')
    expect(st(w).requesters).toHaveLength(2)
  })

  // One exact match needs no menu — pick it and close.
  it('takes a single exact match without offering a menu', async () => {
    searchUserByEmailApi.mockResolvedValue({ items: [ALEX, SAM], responseSearchTerm: 'Alex' })
    const w = await factory()
    await search(w, 'Alex')
    expect(st(w).selectedRequester).toMatchObject({ id: 1 })
    expect(st(w).requesters).toEqual([])
    expect(w.emitted('requesterSelected').at(-1)).toEqual([expect.objectContaining({ id: 1 })])
    expect(st(w).requesterEmailSelectorRef.hide).toHaveBeenCalled()
  })

  it('says nothing about a requester in an email field', async () => {
    searchUserByEmailApi.mockResolvedValue({ items: [ALEX], responseSearchTerm: 'alex@x.io' })
    const w = await factory({ isEmail: true })
    await search(w, 'alex@x.io')
    expect(w.emitted('requesterSelected')).toBeUndefined()
  })

  it('still offers a menu when several names match exactly', async () => {
    searchUserByEmailApi.mockResolvedValue({
      items: [ALEX, { id: 3, name: 'Alex', email: 'alex2@x.io' }],
      responseSearchTerm: 'Alex',
    })
    const w = await factory()
    await search(w, 'Alex')
    expect(st(w).requesters).toHaveLength(2)
  })

  it('searches again as the text changes', async () => {
    const w = await factory()
    st(w).searchText = 'bob'
    await flushPromises()
    expect(searchUserByEmailApi).toHaveBeenCalled()
  })
})

describe('FlotoRequesterEmail — typing in the field', () => {
  it('reports what was typed as the value', async () => {
    const w = await factory()
    await w.findComponent(RequesterEmailSelector).vm.$emit('change', 'Bo')
    expect(w.emitted('update:modelValue').at(-1)).toEqual(['Bo'])
    expect(w.emitted('update').at(-1)).toEqual(['Bo'])
  })

  it('reports the id when a record is handed over', async () => {
    const w = await factory()
    await w.findComponent(RequesterEmailSelector).vm.$emit('change', ALEX)
    expect(w.emitted('update:modelValue').at(-1)).toEqual([1])
  })

  it('reports the address in an email field', async () => {
    const w = await factory({ isEmail: true })
    await w.findComponent(RequesterEmailSelector).vm.$emit('change', 'a@b.io')
    expect(w.emitted('update:modelValue').at(-1)).toEqual(['a@b.io'])
  })

  // A stale id must not leak into the submit payload while the user retypes.
  it('clears the parent id as soon as the user types', async () => {
    const w = await factory()
    await w.findComponent(RequesterEmailSelector).vm.$emit('change', 'Bo')
    expect(w.emitted('requesterSelected').at(-1)).toEqual([])
  })

  it('clears the parent id in an email field only through the value', async () => {
    const w = await factory({ isEmail: true })
    await w.findComponent(RequesterEmailSelector).vm.$emit('change', 'a@b.io')
    expect(w.emitted('requesterSelected')).toBeUndefined()
  })

  it('forgets the resolved requester once the text no longer matches', async () => {
    const w = await factory()
    st(w).selectedRequester = ALEX
    await w.findComponent(RequesterEmailSelector).vm.$emit('change', 'Bo')
    expect(st(w).selectedRequester).toBeUndefined()
  })

  it('keeps the resolved requester while the text still matches', async () => {
    const w = await factory()
    st(w).selectedRequester = ALEX
    await w.findComponent(RequesterEmailSelector).vm.$emit('change', 'Alex')
    expect(st(w).selectedRequester).toMatchObject({ id: 1 })
  })
})

describe('FlotoRequesterEmail — picking from the menu', () => {
  it('takes the chosen requester', async () => {
    const w = await factory()
    await w.findComponent(RequesterEmailSelector).vm.$emit('select', ALEX)
    expect(st(w).selectedRequester).toMatchObject({ id: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([1])
    expect(w.emitted('update').at(-1)).toEqual([1])
    expect(st(w).searchText).toBe('Alex')
  })

  it('names the chosen requester for the parent', async () => {
    const w = await factory()
    await w.findComponent(RequesterEmailSelector).vm.$emit('select', ALEX)
    expect(w.emitted('requesterSelected').at(-1)).toEqual([expect.objectContaining({ id: 1 })])
  })

  it('says nothing about a requester in an email field', async () => {
    const w = await factory({ isEmail: true })
    await w.findComponent(RequesterEmailSelector).vm.$emit('select', ALEX)
    expect(w.emitted('requesterSelected')).toBeUndefined()
    expect(st(w).searchText).toBe('alex@x.io')
  })

  it('does nothing when nothing was chosen', async () => {
    const w = await factory()
    await w.findComponent(RequesterEmailSelector).vm.$emit('select', undefined)
    expect(st(w).selectedRequester).toBeUndefined()
  })

  it('relays a blur to the parent', async () => {
    const w = await factory()
    await w.findComponent(RequesterEmailSelector).vm.$emit('blur', 'text')
    expect(w.emitted('blur').at(-1)).toEqual(['text'])
  })
})

describe('FlotoRequesterEmail — resolving the saved value', () => {
  // The byemail endpoint returns the FIRST name match, which is the wrong user
  // when two requesters share a name; the saved id is exact.
  it('resolves by the saved id on the initial load', async () => {
    getUserApi.mockResolvedValue({ id: 1, name: 'Alex', email: 'alex@x.io' })
    const w = await factory({ modelValue: 'Alex', requesterId: 1, showHint: true })
    expect(getUserApi).toHaveBeenCalledWith('requester', 1, { notify: false })
    expect(apiGet).not.toHaveBeenCalled()
    // Both the immediate modelValue watcher and onMounted resolve on load;
    // resolving by id makes the second one harmless.
    expect(w.emitted('set-default-value')).toHaveLength(2)
    expect(w.emitted('update:modelValue').at(-1)).toEqual([1])
    expect(st(w).searchText).toBe('Alex')
  })

  it('marks a saved requester who has been archived', async () => {
    getUserApi.mockResolvedValue({ id: 1, name: 'Alex', removed: true })
    const w = await factory({ modelValue: 'Alex', requesterId: 1, showHint: true })
    expect(st(w).selectedRequester.removed).toBe(true)
  })

  it('resolves nothing when the id lookup returns nobody', async () => {
    getUserApi.mockResolvedValue(null)
    const w = await factory({ modelValue: 'Alex', requesterId: 1, showHint: true })
    expect(st(w).selectedRequester).toBeUndefined()
  })

  it('resolves by name once the value has been changed', async () => {
    apiGet.mockResolvedValue({ id: 2, name: 'Sam' })
    const w = await factory({ modelValue: 'Alex', requesterId: 1, showHint: true })
    apiGet.mockClear()
    st(w).isInitialLoad = false
    st(w).selectedRequester = undefined
    st(w).handleBlur(true)
    await flushPromises()
    expect(apiGet).toHaveBeenCalledWith('/requester/byemail/Alex', { notify: false })
  })

  it('resolves a plain name through the byemail endpoint', async () => {
    apiGet.mockResolvedValue({ id: 2, name: 'Sam', email: 's@x.io' })
    const w = await factory({ modelValue: 'Sam', showHint: true })
    expect(apiGet).toHaveBeenCalledWith('/requester/byemail/Sam', { notify: false })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([2])
    expect(w.emitted('requesterSelected').at(-1)).toEqual([expect.objectContaining({ id: 2 })])
  })

  it('leaves the typed name in the box when nobody matches', async () => {
    apiGet.mockRejectedValue(new Error('404'))
    const w = await factory({ modelValue: 'Nobody', showHint: true })
    expect(st(w).searchText).toBe('Nobody')
    expect(st(w).selectedRequester).toBeUndefined()
  })

  it('resolves a saved numeric id through the user endpoint', async () => {
    getUserApi.mockResolvedValue({ id: 5, name: 'Numeric' })
    const w = await factory({ modelValue: 5, showHint: true })
    expect(getUserApi).toHaveBeenCalledWith('requester', 5, { notify: false })
    expect(st(w).selectedRequester).toMatchObject({ id: 5 })
    expect(st(w).searchText).toBe('Numeric')
    expect(w.emitted('blur').at(-1)).toEqual(['Numeric'])
  })

  it('resolves nothing when the numeric lookup returns nobody', async () => {
    getUserApi.mockResolvedValue(null)
    const w = await factory({ modelValue: 5, showHint: true })
    expect(st(w).selectedRequester).toBeUndefined()
  })

  it('resolves nothing without a hint to fill in', async () => {
    await factory({ modelValue: 'Alex' })
    expect(apiGet).not.toHaveBeenCalled()
    expect(getUserApi).not.toHaveBeenCalled()
  })

  it('resolves nothing for an empty value', async () => {
    await factory({ modelValue: '   ', showHint: true })
    expect(apiGet).not.toHaveBeenCalled()
  })

  it('resolves nothing when a requester is already resolved', async () => {
    const w = await factory({ showHint: true })
    st(w).selectedRequester = ALEX
    apiGet.mockClear()
    st(w).handleBlur(true)
    await flushPromises()
    expect(apiGet).not.toHaveBeenCalled()
  })

  it('marks the field left so the create hint can show', async () => {
    const w = await factory({ modelValue: 'Nobody', showHint: true })
    st(w).handleBlur(true)
    expect(st(w).isBlured).toBe(true)
  })

  it('does not mark the field left on a passive resolve', async () => {
    const w = await factory({ modelValue: 'Nobody', showHint: true })
    st(w).isBlured = false
    st(w).handleBlur()
    expect(st(w).isBlured).toBe(false)
  })
})

describe('FlotoRequesterEmail — a portal user', () => {
  beforeEach(() => {
    auth.isPortalLogin.value = true
  })

  it('resolves nothing at all', async () => {
    await factory({ modelValue: 'Alex', showHint: true })
    expect(apiGet).not.toHaveBeenCalled()
    expect(getUserApi).not.toHaveBeenCalled()
  })

  it('clears the parent id when raising a ticket for someone else', async () => {
    portal.onBehalf.value = true
    const w = await factory({ showHint: true })
    st(w).handleBlur()
    expect(st(w).isBlured).toBe(true)
    expect(w.emitted('requesterSelected').at(-1)).toEqual([])
  })

  // Wiping the id here would undo the form's own self-match.
  it('leaves an already-resolved id alone', async () => {
    portal.onBehalf.value = true
    const w = await factory({ showHint: true, requesterId: 7 })
    st(w).handleBlur()
    expect(st(w).isBlured).toBe(false)
  })

  it('leaves the id alone when they may only raise their own tickets', async () => {
    const w = await factory({ showHint: true })
    st(w).handleBlur()
    expect(st(w).isBlured).toBe(false)
  })
})

describe('FlotoRequesterEmail — the value changing from outside', () => {
  it('shows a name the parent set', async () => {
    const w = await factory({ showHint: true })
    await w.setProps({ modelValue: 'Bob' })
    expect(st(w).searchText).toBe('Bob')
  })

  // A form rule "Clear Value" would otherwise leave the old name on screen.
  it('empties the box when the parent clears the value', async () => {
    getUserApi.mockResolvedValue({ id: 5, name: 'Numeric' })
    const w = await factory({ modelValue: 5, showHint: true })
    await w.setProps({ modelValue: undefined })
    expect(st(w).searchText).toBe('')
    expect(st(w).selectedRequester).toBeUndefined()
    expect(st(w).isInitialLoad).toBe(false)
  })

  it('does not re-resolve while the user is typing', async () => {
    const w = await factory({ showHint: true })
    st(w).isDirty = true
    apiGet.mockClear()
    await w.setProps({ modelValue: 'Bob' })
    await flushPromises()
    expect(apiGet).not.toHaveBeenCalled()
  })
})

describe('FlotoRequesterEmail — form rules and user creation', () => {
  const handlerFor = (event) => busOn.mock.calls.find((c) => c[0] === event)?.[1]

  it('listens for the form-rule blur', async () => {
    await factory()
    expect(handlerFor('app:form:reqeusteremail:blur')).toBeTypeOf('function')
  })

  // An email-only field is not a requester field; the rule does not apply.
  it('does not listen for it in an email field', async () => {
    await factory({ isEmail: true })
    expect(handlerFor('app:form:reqeusteremail:blur')).toBeUndefined()
  })

  // On edit a requester is already cached, and that cache would make the
  // resolve skip, silently dropping the value the rule set.
  it('drops the cached requester so a rule-set value is re-resolved', async () => {
    apiGet.mockResolvedValue({ id: 2, name: 'Sam' })
    const w = await factory({ modelValue: 'Sam', showHint: true })
    st(w).selectedRequester = ALEX
    st(w).isDirty = true
    apiGet.mockClear()
    handlerFor('app:form:reqeusteremail:blur')()
    await flushPromises()
    expect(st(w).isDirty).toBe(false)
    expect(st(w).isInitialLoad).toBe(false)
    expect(apiGet).toHaveBeenCalledWith('/requester/byemail/Sam', { notify: false })
  })

  it('searches for a requester who was just created', async () => {
    const w = await factory()
    handlerFor('app:form:reqeusteremail:user:create')({ name: 'Fresh' })
    await flushPromises()
    expect(st(w).searchText).toBe('Fresh')
    expect(searchUserByEmailApi).toHaveBeenCalledWith(false, {}, 'Fresh', false)
  })

  it('listens for a created user even in an email field', async () => {
    await factory({ isEmail: true })
    expect(handlerFor('app:form:reqeusteremail:user:create')).toBeTypeOf('function')
  })
})
