import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../search-bar-provider.vue', () => ({
  default: {
    name: 'SearchBarProvider',
    template: '<div class="search-bar-provider"><slot /></div>',
    props: [
      'moduleName',
      'preventApi',
      'preventSupportedApi',
      'subModuleName',
      'credentialProfileType',
      'isRequester',
    ],
  },
}))

const { resetSearchSpy } = vi.hoisted(() => ({ resetSearchSpy: vi.fn() }))
vi.mock('../search.vue', () => ({
  default: {
    name: 'Search',
    template: '<div class="search" />',
    props: ['moduleName', 'onlyKeywords', 'credentialProfileType', 'isRequester', 'modelValue'],
    methods: {
      addKeyword() {},
      resetSearch(notifyParent) {
        resetSearchSpy(notifyParent)
      },
    },
  },
}))

// Deliberate direct import: this suite tests the component itself.
// nosemgrep: semgrep.no-import-floto-components
import FlotoSearchBar from '../_base-search-bar.vue'

describe('FlotoSearchBar', () => {
  let wrapper

  const factory = (props = {}) => {
    return shallowMount(FlotoSearchBar, {
      props: {
        moduleName: 'request',
        ...props,
      },
      global: { renderStubDefaultSlot: true },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── Rendering ──
  describe('rendering', () => {
    it('renders without errors', () => {
      wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name FlotoSearchBar', () => {
      wrapper = factory()
      expect(wrapper.vm.$options.name).toBe('FlotoSearchBar')
    })

    it('renders SearchBarProvider', () => {
      wrapper = factory()
      expect(wrapper.findComponent({ name: 'SearchBarProvider' }).exists()).toBe(true)
    })

    it('renders Search component', () => {
      wrapper = factory()
      expect(wrapper.findComponent({ name: 'Search' }).exists()).toBe(true)
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('modelValue defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('modelValue')).toBeUndefined()
    })

    it('value defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('value')).toBeUndefined()
    })

    it('onlyKeywords defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('onlyKeywords')).toBe(false)
    })

    it('preventSupportedApi defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('preventSupportedApi')).toBe(false)
    })

    it('subModuleName defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('subModuleName')).toBeUndefined()
    })

    it('credentialProfileType defaults to agent', () => {
      wrapper = factory()
      expect(wrapper.props('credentialProfileType')).toBe('agent')
    })

    it('isRequester defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('isRequester')).toBe(false)
    })
  })

  // ── currentValue ──
  describe('currentValue', () => {
    it('prefers modelValue over value', () => {
      wrapper = factory({ modelValue: [{ key: 'a' }], value: [{ key: 'b' }] })
      expect(wrapper.vm.currentValue).toEqual([{ key: 'a' }])
    })

    it('falls back to value when modelValue is undefined', () => {
      wrapper = factory({ value: [{ key: 'b' }] })
      expect(wrapper.vm.currentValue).toEqual([{ key: 'b' }])
    })

    it('returns undefined when both are undefined', () => {
      wrapper = factory()
      expect(wrapper.vm.currentValue).toBeUndefined()
    })
  })

  // ── handleChange ──
  describe('handleChange', () => {
    it('emits change event', () => {
      wrapper = factory()
      wrapper.vm.handleChange({ key: 'test' })
      expect(wrapper.emitted('change')).toBeTruthy()
      expect(wrapper.emitted('change')[0]).toEqual([{ key: 'test' }])
    })

    it('emits update:modelValue event', () => {
      wrapper = factory()
      wrapper.vm.handleChange({ key: 'test' })
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ key: 'test' }])
    })
  })

  // ── Props forwarding ──
  describe('props forwarding', () => {
    it('passes moduleName to SearchBarProvider', () => {
      wrapper = factory({ moduleName: 'incident' })
      const provider = wrapper.findComponent({ name: 'SearchBarProvider' })
      expect(provider.props('moduleName')).toBe('incident')
    })

    it('passes onlyKeywords to Search', () => {
      wrapper = factory({ onlyKeywords: true })
      const search = wrapper.findComponent({ name: 'Search' })
      expect(search.props('onlyKeywords')).toBe(true)
    })

    it('passes credentialProfileType to Search', () => {
      wrapper = factory({ credentialProfileType: 'snmp' })
      const search = wrapper.findComponent({ name: 'Search' })
      expect(search.props('credentialProfileType')).toBe('snmp')
    })
  })

  // ── Exposed ──
  describe('exposed', () => {
    it('exposes addKeyword method', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.addKeyword).toBe('function')
    })

    it('forwards resetSearch to the inner search', () => {
      // Render the mocked Search (not an auto-stub) so the ref carries its methods.
      wrapper = shallowMount(FlotoSearchBar, {
        props: { moduleName: 'request' },
        global: { renderStubDefaultSlot: true, stubs: { Search: false } },
      })
      wrapper.vm.resetSearch(false)
      expect(resetSearchSpy).toHaveBeenCalledWith(false)
    })
  })
})
