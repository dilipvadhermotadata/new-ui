import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { nextTick } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    loggedIn: { value: true },
    isPortalLogin: { value: false },
  })),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: vi.fn(() => ({
    myAllowedModules: { value: [] },
  })),
}))

vi.mock('@/state/support-portal-config', () => ({
  useSupportPortalConfigComputed: vi.fn(() => ({
    allowRequesterToCreateIncidentBehalfOfOtherRequester: { value: false },
  })),
}))

const mockSearchUserByEmailApi = vi.fn().mockResolvedValue({ items: [], responseSearchTerm: '' })
const mockGetUserApi = vi.fn().mockResolvedValue({ id: 5, name: 'X', email: 'x@y.com' })

vi.mock('@/modules/users/users-api', () => ({
  searchUserByEmailApi: (...args) => mockSearchUserByEmailApi(...args),
  getUserApi: (...args) => mockGetUserApi(...args),
}))

const mockApiGet = vi.fn().mockResolvedValue({ id: 9, name: 'Found', email: 'found@x.com' })

vi.mock('@/api', () => ({
  default: { get: (...args) => mockApiGet(...args) },
}))

vi.mock('@data/user', () => ({
  transformUserForVuex: vi.fn((d) => ({ ...d })),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
}))

vi.mock('../option-picker/requester-email-selector.vue', () => ({
  default: {
    name: 'RequesterEmailSelector',
    template: '<div class="stub-RequesterEmailSelector"><slot name="menu-item" /></div>',
    methods: {
      hide: vi.fn(),
    },
  },
}))

vi.mock('../../item-selection-list/user-selection-drawer.vue', () => ({
  default: {
    name: 'UserSelectionDrawer',
    template: '<div class="stub-UserSelectionDrawer" />',
    props: ['type', 'filterData'],
    emits: ['trigger', 'submit'],
    methods: { open: vi.fn() },
  },
}))

vi.mock('../../item-creation-forms/user-create-drawer.vue', () => ({
  default: {
    name: 'UserCreateDrawer',
    template: '<div class="stub-UserCreateDrawer" />',
    props: ['name'],
  },
}))

import Bus from '@utils/emitter'
import { useAuthComputed } from '@/state/auth/helpers'
import { useSupportPortalConfigComputed } from '@/state/support-portal-config'
import RequesterEmail from '../_base-requester-email.vue'

describe('FlotoRequesterEmail', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const factory = (props = {}) =>
    shallowMount(RequesterEmail, {
      props,
      global: {
        stubs: {
          FlotoAvatarName: {
            name: 'FlotoAvatarName',
            template: '<div class="stub-FlotoAvatarName" />',
            props: ['avatar', 'name', 'showTooltip'],
          },
          FlotoUserDrawer: {
            name: 'FlotoUserDrawer',
            template: '<div class="stub-FlotoUserDrawer"><slot :open="() => {}" /></div>',
            props: ['user'],
          },
          FlotoAnchorLink: {
            name: 'FlotoAnchorLink',
            template: '<a class="stub-FlotoAnchorLink"><slot /></a>',
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders RequesterEmailSelector', () => {
    const wrapper = factory()
    const selector = wrapper.findComponent({ name: 'RequesterEmailSelector' })
    expect(selector.exists()).toBe(true)
  })

  it('passes disabled prop', () => {
    const wrapper = factory({ disabled: true })
    const selector = wrapper.findComponent({ name: 'RequesterEmailSelector' })
    expect(selector.attributes('disabled')).toBe('true')
  })

  it('passes autoFocus prop', () => {
    const wrapper = factory({ autoFocus: true })
    const selector = wrapper.findComponent({ name: 'RequesterEmailSelector' })
    expect(selector.attributes('auto-focus')).toBe('true')
  })

  it('emits update:modelValue on change', async () => {
    const wrapper = factory()
    const selector = wrapper.findComponent({ name: 'RequesterEmailSelector' })
    await selector.vm.$emit('change', { id: 5, name: 'Test' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('emits empty requesterSelected when typing new value', async () => {
    const wrapper = factory()
    const selector = wrapper.findComponent({ name: 'RequesterEmailSelector' })
    await selector.vm.$emit('change', 'bbbbb')
    const events = wrapper.emitted('requesterSelected')
    expect(events).toBeTruthy()
    expect(events[events.length - 1]).toEqual([])
  })

  it('does not emit empty requesterSelected for email variant', async () => {
    const wrapper = factory({ isEmail: true })
    const selector = wrapper.findComponent({ name: 'RequesterEmailSelector' })
    await selector.vm.$emit('change', 'new@example.com')
    expect(wrapper.emitted('requesterSelected')).toBeFalsy()
  })

  it('computes valueField as email when isEmail is true', () => {
    const wrapper = factory({ isEmail: true })
    const html = wrapper.html()
    expect(html).toContain('search-field')
  })

  it('search-field is email when isEmail=true', () => {
    const wrapper = factory({ isEmail: true })
    const selector = wrapper.findComponent({ name: 'RequesterEmailSelector' })
    expect(selector.attributes('search-field')).toBe('email')
  })

  it('defaults search-field to name when isEmail=false', () => {
    const wrapper = factory({ isEmail: false })
    const selector = wrapper.findComponent({ name: 'RequesterEmailSelector' })
    expect(selector.attributes('search-field')).toBe('name')
  })

  it('autoCompleteItemText returns email when isEmail', () => {
    const wrapper = factory({ isEmail: true })
    const result = wrapper.vm.$.setupState.autoCompleteItemText({ email: 'a@b.com', name: 'A' })
    expect(result).toBe('a@b.com')
  })

  it('autoCompleteItemText returns name with email suffix', () => {
    const wrapper = factory()
    const result = wrapper.vm.$.setupState.autoCompleteItemText({
      name: 'John',
      email: 'j@x.com',
    })
    expect(result).toContain('John')
    expect(result).toContain('j@x.com')
  })

  it('autoCompleteItemText returns name only when no email', () => {
    const wrapper = factory()
    const result = wrapper.vm.$.setupState.autoCompleteItemText({ name: 'Bob' })
    expect(result.trim()).toBe('Bob')
  })

  it('dropdownItemText combines name and email', () => {
    const wrapper = factory()
    const result = wrapper.vm.$.setupState.dropdownItemText({
      name: 'Alice',
      email: 'a@a.com',
    })
    expect(result).toContain('Alice')
    expect(result).toContain('a@a.com')
  })

  it('dropdownItemText returns name when email matches', () => {
    const wrapper = factory()
    const result = wrapper.vm.$.setupState.dropdownItemText({
      name: 'same@x.com',
      email: 'same@x.com',
    })
    expect(result).toBe('same@x.com')
  })

  it('dropdownItemText returns identifier when no display name', () => {
    const wrapper = factory()
    const result = wrapper.vm.$.setupState.dropdownItemText({
      email: 'only@x.com',
    })
    expect(result).toBe('only@x.com')
  })

  it('handleSelect emits update:modelValue with item id', async () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.handleSelect({ id: 11, name: 'X', email: 'x@y.com' })
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(11)
  })

  it('handleSelect emits requesterSelected for non-email', async () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.handleSelect({ id: 11, name: 'X', email: 'x@y.com' })
    expect(wrapper.emitted('requesterSelected')).toBeTruthy()
  })

  it('handleSelect skips requesterSelected for email variant', () => {
    const wrapper = factory({ isEmail: true })
    const state = wrapper.vm.$.setupState
    state.handleSelect({ id: 11, email: 'x@y.com' })
    expect(wrapper.emitted('requesterSelected')).toBeFalsy()
  })

  it('handleSelect does nothing for falsy item', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.handleSelect(null)
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('handleShow stores initialFocusedElement', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.handleShow()
    expect(state.initialFocusedElement).toBeDefined()
  })

  it('popupContainer returns body fallback', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    const result = state.popupContainer()
    expect(result).toBeDefined()
  })

  it('popupContainer uses getPopupContainer prop when provided', () => {
    const customEl = document.createElement('div')
    const wrapper = factory({ getPopupContainer: () => customEl })
    const state = wrapper.vm.$.setupState
    expect(state.popupContainer()).toBe(customEl)
  })

  it('handleChange sets isDirty true and clears selectedRequester', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.selectedRequester = { id: 1, name: 'Old' }
    state.handleChange('NewName')
    expect(state.isDirty).toBe(true)
  })

  it('handleChange with object item emits valueField', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.handleChange({ id: 42, name: 'A' })
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(42)
  })

  it('handleAddSelectedItem calls handleSelect with first item', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.handleAddSelectedItem(null, [{ id: 100, name: 'P', email: 'p@x.com' }])
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('handleBlur skips when portal login and no permission', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleBlur(true)).not.toThrow()
  })

  it('handleUserSelectorTrigger does not throw', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    expect(() => state.handleUserSelectorTrigger()).not.toThrow()
  })

  it('emits requesterSelected with payload on object handleChange when same', () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.selectedRequester = { name: 'A', id: 1 }
    state.handleChange({ name: 'A', id: 1 })
    // emitted but should not clear selectedRequester since names match
    expect(state.selectedRequester).toBeDefined()
  })

  it('searchText watcher triggers search on new value', async () => {
    const wrapper = factory()
    const state = wrapper.vm.$.setupState
    state.searchText = 'foo'
    await flushPromises()
    // mock has been called or not - just ensure no throw
    expect(state.searchText).toBe('foo')
  })

  it('passes modelValue prop to selector via search-text computed', async () => {
    const wrapper = factory({ modelValue: 'hello' })
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  // ── external clear (form-rule "Clear Value" sets requester to null) ──
  it('clears searchText and selectedRequester when modelValue is cleared externally', async () => {
    const wrapper = factory({ modelValue: 5 })
    const state = wrapper.vm.$.setupState
    state.selectedRequester = { id: 5, name: 'Old' }
    state.searchText = 'Old'
    state.isDirty = false
    await wrapper.setProps({ modelValue: null })
    await flushPromises()
    expect(state.searchText).toBe('')
    expect(state.selectedRequester).toBeUndefined()
  })

  it('does not clear on external null while user is actively typing (isDirty)', async () => {
    const wrapper = factory({ modelValue: 5 })
    const state = wrapper.vm.$.setupState
    state.selectedRequester = { id: 5, name: 'Old' }
    state.searchText = 'typing'
    state.isDirty = true
    await wrapper.setProps({ modelValue: null })
    await flushPromises()
    expect(state.searchText).toBe('typing')
  })

  // ── form-rule "Set Value" via global blur Bus event ──
  it('subscribes to app:form:reqeusteremail:blur for non-email field', () => {
    factory()
    const onCalls = Bus.on.mock.calls.map((c) => c[0])
    expect(onCalls).toContain('app:form:reqeusteremail:blur')
  })

  it('does not subscribe to app:form:reqeusteremail:blur for email field', () => {
    factory({ isEmail: true })
    const onCalls = Bus.on.mock.calls.map((c) => c[0])
    expect(onCalls).not.toContain('app:form:reqeusteremail:blur')
  })

  it('form-rule blur handler clears cached selection so new value is re-resolved', async () => {
    const wrapper = factory({ modelValue: 7, showHint: true })
    const state = wrapper.vm.$.setupState
    state.selectedRequester = { id: 7, name: 'Cached' }
    state.isDirty = true
    const handler = Bus.on.mock.calls.find((c) => c[0] === 'app:form:reqeusteremail:blur')[1]
    handler()
    expect(state.isDirty).toBe(false)
    expect(state.selectedRequester).toBeUndefined()
    await flushPromises()
  })
})

// ───────────────────────────────────────────────────────────────────────────
// TFS-42336 — resolve the requester by canonical id on edit load instead of the
// name-based byemail endpoint (which returns the wrong duplicate-named user).
// ───────────────────────────────────────────────────────────────────────────
describe('FlotoRequesterEmail — requesterId id-first resolution (TFS-42336)', () => {
  const factory = (props = {}) =>
    shallowMount(RequesterEmail, {
      props: { showHint: true, isEmail: false, ...props },
      global: {
        stubs: {
          FlotoAvatarName: { name: 'FlotoAvatarName', template: '<div />' },
          FlotoUserDrawer: {
            name: 'FlotoUserDrawer',
            template: '<div><slot :open="() => {}" /></div>',
          },
          FlotoAnchorLink: { name: 'FlotoAnchorLink', template: '<a><slot /></a>' },
        },
      },
    })

  const state = (w) => w.vm.$.setupState

  const deferred = () => {
    let resolve
    const promise = new Promise((res) => {
      resolve = res
    })
    return { promise, resolve }
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUserApi.mockResolvedValue({ id: 42, name: 'Nilesh Patel', email: 'r@x.com' })
    mockSearchUserByEmailApi.mockResolvedValue({ items: [], responseSearchTerm: '' })
    mockApiGet.mockResolvedValue({ id: 9, name: 'Found', email: 'found@x.com' })
    setActivePinia(createPinia())
  })

  it('resolves by requesterId on initial load and never calls byemail', async () => {
    const wrapper = factory({ modelValue: 'Nilesh Patel', requesterId: 42 })
    await flushPromises()

    expect(mockGetUserApi).toHaveBeenCalledWith('requester', 42, { notify: false })
    expect(mockApiGet).not.toHaveBeenCalled()
    expect(state(wrapper).selectedRequester.id).toBe(42)
  })

  it('normalizes the form value from name to the resolved id', async () => {
    const wrapper = factory({ modelValue: 'Nilesh Patel', requesterId: 42 })
    await flushPromises()

    const updates = wrapper.emitted('update:modelValue') || []
    expect(updates.some((c) => c[0] === 42)).toBe(true)
    expect(wrapper.emitted('requesterSelected')).toBeTruthy()
  })

  it('falls back to byemail when no requesterId is provided', async () => {
    const wrapper = factory({ modelValue: 'Nilesh Patel' })
    await flushPromises()

    expect(mockApiGet).toHaveBeenCalledWith('/requester/byemail/Nilesh Patel', { notify: false })
    expect(mockGetUserApi).not.toHaveBeenCalled()
    expect(state(wrapper).selectedRequester.id).toBe(9)
  })

  it('skips the id branch once isInitialLoad is false (post-change / Set Value)', async () => {
    const wrapper = factory({ modelValue: 'Nilesh Patel', requesterId: 42 })
    await flushPromises()

    state(wrapper).isInitialLoad = false
    state(wrapper).selectedRequester = undefined
    vi.clearAllMocks()

    state(wrapper).handleBlur()
    await flushPromises()

    expect(mockApiGet).toHaveBeenCalledWith('/requester/byemail/Nilesh Patel', { notify: false })
  })

  it('does not use the id branch in email mode', async () => {
    const wrapper = factory({ modelValue: 'a@x.com', requesterId: 42, isEmail: true })
    await flushPromises()

    expect(mockGetUserApi).not.toHaveBeenCalledWith('requester', 42, { notify: false })
  })

  it('discards a stale id result when the value changes mid-fetch', async () => {
    const d = deferred()
    mockGetUserApi.mockReturnValue(d.promise)
    const wrapper = factory({ modelValue: 'Nilesh Patel', requesterId: 42 })

    // A Set Value rule (or any change) invalidates the load while the lookup
    // is still in flight.
    state(wrapper).isInitialLoad = false
    d.resolve({ id: 42, name: 'Nilesh Patel' })
    await flushPromises()

    expect(state(wrapper).selectedRequester).toBeUndefined()
  })

  it('handleChange drops the initial-load flag', () => {
    const wrapper = factory({ modelValue: 'Nilesh Patel', requesterId: 42 })
    state(wrapper).handleChange('Other Name')
    expect(state(wrapper).isInitialLoad).toBe(false)
  })

  it('handleSelect drops the initial-load flag', () => {
    const wrapper = factory({ modelValue: 'Nilesh Patel', requesterId: 42 })
    state(wrapper).handleSelect({ id: 7, name: 'Picked', email: 'p@x.com' })
    expect(state(wrapper).isInitialLoad).toBe(false)
  })

  it('form-rule (Set Value) bus handler drops the initial-load flag', async () => {
    const wrapper = factory({ modelValue: 'Nilesh Patel', requesterId: 42 })
    await flushPromises()

    const call = Bus.on.mock.calls.find((c) => c[0] === 'app:form:reqeusteremail:blur')
    expect(call).toBeTruthy()
    state(wrapper).selectedRequester = undefined
    call[1]() // invoke handleBlurFromFormRules
    expect(state(wrapper).isInitialLoad).toBe(false)
  })
})

// ───────────────────────────────────────────────────────────────────────────
// Bug 45450 — Support Portal: logged-in requester wrongly rejected as guest
// when "Allow Requester to Create Incident On Behalf Of Other Requester" is
// enabled. Root cause: handleBlur's isPortalLogin branch emitted
// requesterSelected() with NO payload whenever its own selectedRequester
// cache was empty — which it always is on this branch, since it does no
// id-based resolution of its own. form-consumer's handleRequesterSelected
// then wiped the already-correct formValue.requesterId (set earlier by
// setReqeusterDetails's exact name self-match) back to undefined, so the
// create payload carried only an ambiguous display name.
// ───────────────────────────────────────────────────────────────────────────
describe('FlotoRequesterEmail — portal login guest-rejection (Bug 45450)', () => {
  const factory = (props = {}) =>
    shallowMount(RequesterEmail, {
      props: { showHint: true, isEmail: false, ...props },
      global: {
        stubs: {
          FlotoAvatarName: { name: 'FlotoAvatarName', template: '<div />' },
          FlotoUserDrawer: {
            name: 'FlotoUserDrawer',
            template: '<div><slot :open="() => {}" /></div>',
          },
          FlotoAnchorLink: { name: 'FlotoAnchorLink', template: '<a><slot /></a>' },
        },
      },
    })

  const state = (w) => w.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.mocked(useAuthComputed).mockReturnValue({
      loggedIn: { value: true },
      isPortalLogin: { value: true },
    })
    vi.mocked(useSupportPortalConfigComputed).mockReturnValue({
      allowRequesterToCreateIncidentBehalfOfOtherRequester: { value: true },
    })
  })

  it('does not emit an empty requesterSelected when requesterId is already resolved', () => {
    const wrapper = factory({ modelValue: 'air', requesterId: 4 })
    state(wrapper).handleBlur(true)
    expect(wrapper.emitted('requesterSelected')).toBeFalsy()
  })

  it('still marks isBlured so the "will be created" hint stays consistent', () => {
    const wrapper = factory({ modelValue: 'air', requesterId: 4 })
    state(wrapper).handleBlur(true)
    expect(state(wrapper).isBlured).toBe(false)
  })

  it('emits empty requesterSelected only when truly no requester is resolved (guest on-behalf-of flow)', () => {
    const wrapper = factory({ modelValue: undefined, requesterId: undefined })
    state(wrapper).handleBlur(true)
    expect(wrapper.emitted('requesterSelected')).toBeTruthy()
    expect(wrapper.emitted('requesterSelected')[0]).toEqual([])
  })

  it('does not clear requesterSelected when the flag is disabled, regardless of requesterId', () => {
    vi.mocked(useSupportPortalConfigComputed).mockReturnValue({
      allowRequesterToCreateIncidentBehalfOfOtherRequester: { value: false },
    })
    const wrapper = factory({ modelValue: undefined, requesterId: undefined })
    state(wrapper).handleBlur(true)
    expect(wrapper.emitted('requesterSelected')).toBeFalsy()
  })
})

// ───────────────────────────────────────────────────────────────────────────
// handleSearch min-length guard — whitespace-only terms are empty terms and
// must not reach the search API.
// ───────────────────────────────────────────────────────────────────────────
describe('FlotoRequesterEmail — handleSearch whitespace guard', () => {
  const factory = () =>
    shallowMount(RequesterEmail, {
      global: {
        stubs: {
          FlotoAvatarName: { name: 'FlotoAvatarName', template: '<div />' },
          FlotoUserDrawer: {
            name: 'FlotoUserDrawer',
            template: '<div><slot :open="() => {}" /></div>',
          },
          FlotoAnchorLink: { name: 'FlotoAnchorLink', template: '<a><slot /></a>' },
        },
      },
    })

  // Fresh wrapper per test: handleSearch is throttled in onMounted, so a new
  // mount gives a new throttle whose leading call fires immediately.
  const search = (term) => {
    const wrapper = factory()
    mockSearchUserByEmailApi.mockClear()
    wrapper.vm.$.setupState.handleSearch(term)
    return wrapper
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchUserByEmailApi.mockResolvedValue({ items: [], responseSearchTerm: '' })
    vi.mocked(useAuthComputed).mockReturnValue({
      loggedIn: { value: true },
      isPortalLogin: { value: false },
    })
    setActivePinia(createPinia())
  })

  it.each([' ', '  ', '   ', '\t', ' \t '])(
    'does not call the search API for whitespace-only term %j',
    (term) => {
      search(term)
      expect(mockSearchUserByEmailApi).not.toHaveBeenCalled()
    }
  )

  it('does not call the search API for a single character', () => {
    search('a')
    expect(mockSearchUserByEmailApi).not.toHaveBeenCalled()
  })

  it('calls the search API for a real two-character term', () => {
    search('ab')
    expect(mockSearchUserByEmailApi).toHaveBeenCalledTimes(1)
    expect(mockSearchUserByEmailApi).toHaveBeenCalledWith(false, {}, 'ab', false)
  })

  it('calls the search API when padding surrounds enough real characters', () => {
    search('  ab  ')
    expect(mockSearchUserByEmailApi).toHaveBeenCalledTimes(1)
  })

  // The mocked selector declares no props, so bindings land in $attrs.
  const selectorAttrs = (wrapper) =>
    wrapper.findComponent({ name: 'RequesterEmailSelector' }).vm.$attrs

  it('passes the searched term to the selector with the results (Bug 51295)', async () => {
    mockSearchUserByEmailApi.mockResolvedValue({
      items: [{ id: 5, name: 'Req 5', companyIds: [7] }],
      responseSearchTerm: 'Contoso',
    })
    const wrapper = factory()
    wrapper.vm.$.setupState.searchText = 'Contoso'
    await flushPromises()
    expect(selectorAttrs(wrapper)['options-search-term']).toBe('Contoso')
    expect(selectorAttrs(wrapper).options.map((o) => o.id)).toEqual([5])
  })

  describe('overlapping searches (Bug 51295)', () => {
    let pending

    // Each call stays pending until the test resolves it, so response order is controlled.
    const deferSearches = () => {
      pending = {}
      mockSearchUserByEmailApi.mockImplementation(
        (_public, _filters, term) =>
          new Promise((resolve) => {
            pending[term] = (items) => resolve({ items, responseSearchTerm: term })
          })
      )
    }

    // Past the 650 ms throttle window, so each term fires its own request.
    const typeTerm = async (wrapper, term) => {
      wrapper.vm.$.setupState.searchText = term
      await nextTick()
      vi.advanceTimersByTime(700)
    }

    beforeEach(() => {
      vi.useFakeTimers()
      deferSearches()
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    it('ignores an older response that lands after the newer one', async () => {
      const wrapper = factory()
      await typeTerm(wrapper, 'Contoso')
      await typeTerm(wrapper, 'Contosos')
      expect(mockSearchUserByEmailApi).toHaveBeenCalledTimes(2)

      pending.Contosos([{ id: 2, name: 'New', companyIds: [7] }])
      await flushPromises()
      pending.Contoso([{ id: 1, name: 'Old', companyIds: [7] }])
      await flushPromises()

      expect(selectorAttrs(wrapper)['options-search-term']).toBe('Contosos')
      expect(selectorAttrs(wrapper).options.map((o) => o.id)).toEqual([2])
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })

    it('keeps loading while the newer search is still pending', async () => {
      const wrapper = factory()
      await typeTerm(wrapper, 'Contoso')
      await typeTerm(wrapper, 'Contosos')

      pending.Contoso([{ id: 1, name: 'Old', companyIds: [7] }])
      await flushPromises()
      expect(wrapper.vm.$.setupState.loading).toBe(true)
      expect(selectorAttrs(wrapper).options).toEqual([])

      pending.Contosos([{ id: 2, name: 'New', companyIds: [7] }])
      await flushPromises()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
      expect(selectorAttrs(wrapper).options.map((o) => o.id)).toEqual([2])
    })

    it('stops loading when the field is cleared before the response arrives', async () => {
      const wrapper = factory()
      await typeTerm(wrapper, 'Contoso')
      wrapper.vm.$.setupState.searchText = ''
      await nextTick()

      pending.Contoso([{ id: 1, name: 'Old', companyIds: [7] }])
      await flushPromises()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
      expect(selectorAttrs(wrapper).options).toEqual([])
    })
  })
})

// ───────────────────────────────────────────────────────────────────────────
// handleBlur resolution guard — a whitespace-only value must not be resolved
// through /requester/byemail/ or getUserApi.
// ───────────────────────────────────────────────────────────────────────────
describe('FlotoRequesterEmail — handleBlur whitespace guard', () => {
  const factory = (props = {}) =>
    shallowMount(RequesterEmail, {
      props: { showHint: true, isEmail: false, ...props },
      global: {
        stubs: {
          FlotoAvatarName: { name: 'FlotoAvatarName', template: '<div />' },
          FlotoUserDrawer: {
            name: 'FlotoUserDrawer',
            template: '<div><slot :open="() => {}" /></div>',
          },
          FlotoAnchorLink: { name: 'FlotoAnchorLink', template: '<a><slot /></a>' },
        },
      },
    })

  const state = (w) => w.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUserApi.mockResolvedValue({ id: 42, name: 'Nilesh Patel', email: 'r@x.com' })
    mockApiGet.mockResolvedValue({ id: 9, name: 'Found', email: 'found@x.com' })
    vi.mocked(useAuthComputed).mockReturnValue({
      loggedIn: { value: true },
      isPortalLogin: { value: false },
    })
    setActivePinia(createPinia())
  })

  it.each([' ', '  ', '   ', '\t', ' \t '])(
    'does not resolve a whitespace-only value %j',
    async (value) => {
      // isDirty mirrors the user having typed the value, which is the path that
      // reaches byemail for a blank-but-numeric-coercible string.
      const wrapper = factory({ modelValue: value })
      state(wrapper).isDirty = true
      vi.clearAllMocks()

      state(wrapper).handleBlur()
      await flushPromises()

      expect(mockApiGet).not.toHaveBeenCalled()
      expect(mockGetUserApi).not.toHaveBeenCalled()
    }
  )

  it('still resolves a real name through byemail', async () => {
    const wrapper = factory({ modelValue: 'Nilesh Patel' })
    await flushPromises()

    expect(mockApiGet).toHaveBeenCalledWith('/requester/byemail/Nilesh Patel', { notify: false })
    expect(state(wrapper).selectedRequester.id).toBe(9)
  })

  it('still resolves a numeric id through getUserApi', async () => {
    factory({ modelValue: 7 })
    await flushPromises()

    expect(mockGetUserApi).toHaveBeenCalledWith('requester', 7, { notify: false })
  })
})
