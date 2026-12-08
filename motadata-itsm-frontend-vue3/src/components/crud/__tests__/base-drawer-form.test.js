import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoDrawerForm from '../_base-drawer-form.vue'

const FlotoDrawerStub = {
  name: 'FlotoDrawer',
  template:
    '<div class="stub-FlotoDrawer"><slot /><slot name="trigger" /><slot name="title" /><div v-if="$slots.subtitle" class="stub-subtitle"><slot name="subtitle" /></div><slot name="actions" :hide="hide" /></div>',
  methods: {
    show() {},
    hide() {},
  },
}

const FlotoFormStub = {
  name: 'FlotoForm',
  template: '<div class="stub-FlotoForm"><slot /><slot name="submit" /></div>',
  methods: {
    submit() {},
  },
}

describe('FlotoDrawerForm', () => {
  let wrapper

  const factory = (props = {}, options = {}) => {
    return shallowMount(FlotoDrawerForm, {
      props: {
        ...props,
      },
      global: {
        stubs: {
          FlotoDrawer: FlotoDrawerStub,
          FlotoForm: FlotoFormStub,
        },
      },
      ...options,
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

    it('has component name FlotoDrawerForm', () => {
      wrapper = factory()
      expect(wrapper.vm.$options.name).toBe('FlotoDrawerForm')
    })

    it('renders FlotoForm stub', () => {
      wrapper = factory()
      expect(wrapper.find('.stub-FlotoForm').exists()).toBe(true)
    })

    it('renders FlotoDrawer stub', () => {
      wrapper = factory()
      expect(wrapper.find('.stub-FlotoDrawer').exists()).toBe(true)
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('open defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('open')).toBe(false)
    })

    it('width defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('width')).toBeUndefined()
    })
  })

  // ── Props ──
  describe('props', () => {
    it('accepts open prop', () => {
      wrapper = factory({ open: true })
      expect(wrapper.props('open')).toBe(true)
    })

    it('accepts width as number', () => {
      wrapper = factory({ width: 500 })
      expect(wrapper.props('width')).toBe(500)
    })

    it('accepts width as string', () => {
      wrapper = factory({ width: '50%' })
      expect(wrapper.props('width')).toBe('50%')
    })
  })

  // ── Emits ──
  describe('emits', () => {
    it('handleSave emits submit', () => {
      wrapper = factory()
      wrapper.vm.handleSave()
      expect(wrapper.emitted('submit')).toHaveLength(1)
    })

    it('handleCancel emits cancel', () => {
      wrapper = factory()
      wrapper.vm.handleCancel()
      expect(wrapper.emitted('cancel')).toHaveLength(1)
    })
  })

  // ── Exposed methods ──
  describe('exposed methods', () => {
    it('exposes submit method', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.submit).toBe('function')
    })

    it('exposes hide method', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.hide).toBe('function')
    })

    it('exposes show method', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.show).toBe('function')
    })
  })

  // ── Slots ──
  describe('slots', () => {
    it('renders trigger slot', () => {
      wrapper = factory(
        {},
        {
          slots: {
            trigger: '<button>Open</button>',
          },
        }
      )
      expect(wrapper.text()).toContain('Open')
    })

    it('renders header slot', () => {
      wrapper = factory(
        {},
        {
          slots: {
            header: '<h1>Title</h1>',
          },
        }
      )
      expect(wrapper.text()).toContain('Title')
    })

    it('forwards the subtitle slot to FlotoDrawer', () => {
      wrapper = factory(
        {},
        {
          slots: {
            subtitle: 'Drawer subtitle',
          },
        }
      )
      expect(wrapper.find('.stub-subtitle').text()).toBe('Drawer subtitle')
    })

    it('does not pass a subtitle slot to FlotoDrawer when none is given', () => {
      wrapper = factory()
      expect(wrapper.find('.stub-subtitle').exists()).toBe(false)
    })
  })
})
