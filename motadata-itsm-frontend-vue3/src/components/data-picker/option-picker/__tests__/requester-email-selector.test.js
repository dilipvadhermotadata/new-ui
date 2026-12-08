import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useCompanyStore } from '@/state/company/companyStore'
import { useMspConfigStore } from '@/state/msp-config/mspConfigStore'

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: vi.fn(() => ({ loggedIn: true, isRtl: false })),
}))

vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: {
    ARROW_UP: 'ArrowUp',
    ARROW_DOWN: 'ArrowDown',
    ENTER: 'Enter',
  },
}))

vi.mock('mousetrap', () => ({
  default: {
    bind: vi.fn(),
    unbind: vi.fn(),
  },
}))

import RequesterEmailSelector from '../requester-email-selector.vue'

const factory = (props = {}) =>
  shallowMount(RequesterEmailSelector, {
    props: {
      searchField: 'name',
      options: [],
      ...props,
    },
    global: {
      stubs: {
        DynamicScroller: {
          name: 'DynamicScroller',
          template: '<div class="stub-DynamicScroller" />',
          props: ['items', 'minItemSize', 'keyField', 'emitUpdate'],
        },
        DynamicScrollerItem: {
          name: 'DynamicScrollerItem',
          template: '<div class="stub-DynamicScrollerItem"><slot /></div>',
          props: ['item', 'active', 'sizeDependencies', 'dataIndex', 'dataActive'],
        },
      },
    },
  })

describe('RequesterEmailSelector', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(factory().exists()).toBe(true)
  })

  it('handleChange emits change and update:modelValue', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.handleChange('hello')
    expect(wrapper.emitted('change')[0][0]).toBe('hello')
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe('hello')
  })

  it('handleChange opens dropdown when options exist', () => {
    const options = [{ key: 1, name: 'A' }]
    const wrapper = factory({ options })
    wrapper.vm.$.setupState.handleChange('hello')
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(true)
  })

  it('handleChange does not open when searchText empty', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.handleChange('')
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(false)
  })

  it('handleHide hides dropdown', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.isDropdownOpen = true
    wrapper.vm.$.setupState.handleHide()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(false)
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('handleShow shows dropdown', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.handleShow()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(true)
    expect(wrapper.emitted('show')).toBeTruthy()
  })

  it('handleShow skips when disabled', () => {
    const wrapper = factory({ disabled: true })
    wrapper.vm.$.setupState.handleShow()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(false)
  })

  it('toggleDropdown toggles state', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.toggleDropdown()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(true)
    wrapper.vm.$.setupState.toggleDropdown()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(false)
  })

  it('handleVisibilityChange true shows', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.handleVisibilityChange(true)
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(true)
  })

  it('handleVisibilityChange false hides', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.isDropdownOpen = true
    wrapper.vm.$.setupState.handleVisibilityChange(false)
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(false)
  })

  it('optionsToDisplay returns all options when no search', () => {
    const options = [
      { key: 1, name: 'A' },
      { key: 2, name: 'B' },
    ]
    const wrapper = factory({ options, searchText: '' })
    expect(wrapper.vm.$.setupState.optionsToDisplay).toHaveLength(2)
  })

  it('optionsToDisplay filters by search', () => {
    const options = [
      { key: 1, name: 'Alice', email: 'a@x.com' },
      { key: 2, name: 'Bob', email: 'b@y.com' },
    ]
    const wrapper = factory({ options, searchText: 'ali' })
    expect(wrapper.vm.$.setupState.optionsToDisplay).toHaveLength(1)
  })

  it('optionsToDisplay matches by email', () => {
    const options = [
      { key: 1, name: 'Alice', email: 'a@x.com' },
      { key: 2, name: 'Bob', email: 'b@y.com' },
    ]
    const wrapper = factory({ options, searchText: 'b@y' })
    expect(wrapper.vm.$.setupState.optionsToDisplay).toHaveLength(1)
  })

  it('optionsToDisplay keeps requesters whose company name contains the search', () => {
    const options = [
      { key: 1, name: 'Req 1', email: 'r1@x.in', companyIds: [1] },
      { key: 2, name: 'Con 1', email: 'c1@y.in', companyIds: [2] },
      { key: 3, name: 'Other', email: 'o@z.in', companyIds: [2] },
    ]
    const wrapper = factory({ options, searchText: 'con' })
    useCompanyStore().companiesOptions = [
      { id: 1, name: 'Contoso' },
      { id: 2, name: 'Acme' },
    ]
    const displayed = wrapper.vm.$.setupState.optionsToDisplay
    expect(displayed.map((o) => o.key)).toEqual([1, 2])
  })

  it('optionsToDisplay matches a company name in the middle, like name/email', () => {
    const options = [
      { key: 1, name: 'Req 1', email: 'r1@x.in', companyIds: [1] },
      { key: 2, name: 'Req 2', email: 'r2@x.in', companyIds: [2] },
    ]
    const wrapper = factory({ options, searchText: 'corp' })
    useCompanyStore().companiesOptions = [
      { id: 1, name: 'Acme Corp' },
      { id: 2, name: 'Globex' },
    ]
    expect(wrapper.vm.$.setupState.optionsToDisplay.map((o) => o.key)).toEqual([1])
  })

  it('shows server results for the current term unfiltered when the company store is empty (Bug 51295)', () => {
    const options = [
      { key: 1, name: 'Req 1', email: 'r1@x.in', companyIds: [7] },
      { key: 2, name: 'Req 2', email: 'r2@x.in', companyIds: [7] },
    ]
    useCompanyStore().companiesOptions = []
    const wrapper = factory({ options, searchText: 'Contoso', optionsSearchTerm: 'Contoso' })
    expect(wrapper.vm.$.setupState.optionsToDisplay.map((o) => o.key)).toEqual([1, 2])
  })

  it('still filters stale results fetched for a different term', () => {
    const options = [
      { key: 1, name: 'Alice', email: 'a@x.com' },
      { key: 2, name: 'Bob', email: 'b@y.com' },
    ]
    const wrapper = factory({ options, searchText: 'ali', optionsSearchTerm: 'al' })
    expect(wrapper.vm.$.setupState.optionsToDisplay.map((o) => o.key)).toEqual([1])
  })

  it('loads the company store once on search when MSP is on and it is not loaded', async () => {
    useMspConfigStore().config = { enableMsp: true }
    const companyStore = useCompanyStore()
    const initSpy = vi.spyOn(companyStore, 'init').mockResolvedValue()
    const wrapper = factory({ searchText: '' })
    await wrapper.setProps({ searchText: 'a' })
    expect(initSpy).not.toHaveBeenCalled()
    await wrapper.setProps({ searchText: 'ac' })
    await wrapper.setProps({ searchText: 'acm' })
    expect(initSpy).toHaveBeenCalledTimes(1)
  })

  it('does not load the company store when MSP is off or it is already loaded', async () => {
    const companyStore = useCompanyStore()
    const initSpy = vi.spyOn(companyStore, 'init').mockResolvedValue()
    const wrapper = factory({ searchText: '' })
    await wrapper.setProps({ searchText: 'acme' })
    useMspConfigStore().config = { enableMsp: true }
    companyStore.isCompaniesLoaded = true
    await wrapper.setProps({ searchText: 'acme corp' })
    expect(initSpy).not.toHaveBeenCalled()
  })

  it('selectItem emits select and blur and hides', () => {
    const wrapper = factory()
    const item = { key: 1, name: 'X' }
    wrapper.vm.$.setupState.selectItem(item)
    expect(wrapper.emitted('select')[0][0]).toEqual(item)
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  it('handleKeyUp ArrowUp triggers upHandler', () => {
    const options = [{ key: 1 }, { key: 2 }]
    const wrapper = factory({ options })
    wrapper.vm.$.setupState.isDropdownOpen = true
    const e = {
      key: 'ArrowUp',
      stopImmediatePropagation: vi.fn(),
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    }
    wrapper.vm.$.setupState.handleKeyUp(e)
    expect(e.stopImmediatePropagation).toHaveBeenCalled()
  })

  it('handleKeyUp ArrowDown triggers downHandler', () => {
    const options = [{ key: 1 }, { key: 2 }]
    const wrapper = factory({ options })
    wrapper.vm.$.setupState.isDropdownOpen = true
    const e = {
      key: 'ArrowDown',
      stopImmediatePropagation: vi.fn(),
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    }
    wrapper.vm.$.setupState.handleKeyUp(e)
    expect(e.stopImmediatePropagation).toHaveBeenCalled()
  })

  it('handleKeyUp Enter selects current item when open', () => {
    const options = [{ key: 1, name: 'X' }]
    const wrapper = factory({ options })
    wrapper.vm.$.setupState.isDropdownOpen = true
    wrapper.vm.$.setupState.currentIndex = 0
    const e = {
      key: 'Enter',
      stopImmediatePropagation: vi.fn(),
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    }
    wrapper.vm.$.setupState.handleKeyUp(e)
    expect(wrapper.emitted('select')).toBeTruthy()
  })

  it('handleKeyUp avoids handling when avoidKeyboardNavigation', () => {
    const wrapper = factory({ avoidKeyboardNavigation: true })
    const e = { key: 'ArrowUp', stopImmediatePropagation: vi.fn() }
    wrapper.vm.$.setupState.handleKeyUp(e)
    expect(e.stopImmediatePropagation).not.toHaveBeenCalled()
  })

  it('upHandler opens dropdown when closed', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.isDropdownOpen = false
    wrapper.vm.$.setupState.upHandler({})
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(true)
  })

  it('downHandler opens dropdown when closed', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.isDropdownOpen = false
    wrapper.vm.$.setupState.downHandler({})
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(true)
  })

  it('selectCurrentItem selects from optionsToDisplay', () => {
    const options = [{ key: 1, name: 'X' }]
    const wrapper = factory({ options })
    wrapper.vm.$.setupState.currentIndex = 0
    wrapper.vm.$.setupState.selectCurrentItem()
    expect(wrapper.emitted('select')).toBeTruthy()
  })

  it('hasOptionsOpen returns true when open and has options', () => {
    const wrapper = factory({ options: [{ key: 1 }] })
    wrapper.vm.$.setupState.isDropdownOpen = true
    expect(wrapper.vm.$.setupState.hasOptionsOpen()).toBe(true)
  })

  it('hasOptionsOpen returns false when closed', () => {
    const wrapper = factory({ options: [{ key: 1 }] })
    expect(wrapper.vm.$.setupState.hasOptionsOpen()).toBe(false)
  })

  it('resetCurrentIndex sets to found index', () => {
    const options = [{ key: 5 }, { key: 6 }]
    const wrapper = factory({ options, modelValue: 6 })
    wrapper.vm.$.setupState.resetCurrentIndex()
    expect(wrapper.vm.$.setupState.currentIndex).toBe(1)
  })

  it('exposed show calls handleShow', () => {
    const wrapper = factory()
    wrapper.vm.$.exposed.show()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(true)
  })

  it('exposed hide calls handleHide', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.isDropdownOpen = true
    wrapper.vm.$.exposed.hide()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(false)
  })

  it('watches options to open dropdown when searchText present AND focused', async () => {
    const wrapper = factory({ searchText: 'hi' })
    wrapper.vm.$.setupState.isFocused = true
    await wrapper.setProps({ options: [{ key: 1, name: 'A' }] })
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(true)
  })

  it('does NOT auto-open from options when not focused (programmatic load)', async () => {
    const wrapper = factory({ searchText: 'hi' })
    // isFocused defaults to false → a load-time options population must not open it
    await wrapper.setProps({ options: [{ key: 1, name: 'A' }] })
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(false)
  })

  it('watches searchText to open when options present AND focused', async () => {
    const wrapper = factory({ options: [{ key: 1, name: 'A' }] })
    wrapper.vm.$.setupState.isFocused = true
    await wrapper.setProps({ searchText: 'A' })
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(true)
  })

  it('does NOT auto-open from searchText when not focused (programmatic load)', async () => {
    const wrapper = factory({ options: [{ key: 1, name: 'A' }] })
    await wrapper.setProps({ searchText: 'A' })
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDropdownOpen).toBe(false)
  })

  it('handleInputFocus sets isFocused and emits focus', () => {
    const wrapper = factory()
    wrapper.vm.$.setupState.handleInputFocus({})
    expect(wrapper.vm.$.setupState.isFocused).toBe(true)
    expect(wrapper.emitted('focus')).toBeTruthy()
  })

  it('handleInputBlur clears isFocused and emits blur with searchText', () => {
    const wrapper = factory({ searchText: 'abc' })
    wrapper.vm.$.setupState.isFocused = true
    wrapper.vm.$.setupState.handleInputBlur()
    expect(wrapper.vm.$.setupState.isFocused).toBe(false)
    expect(wrapper.emitted('blur')[0][0]).toBe('abc')
  })

  it('enterHandler bubbles when no options open', () => {
    const wrapper = factory()
    const e = {
      stopImmediatePropagation: vi.fn(),
      stopPropagation: vi.fn(),
      preventDefault: vi.fn(),
    }
    wrapper.vm.$.setupState.enterHandler(e)
    // dropdown closed, options empty - should bubble
    expect(e.preventDefault).not.toHaveBeenCalled()
  })
})
