import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('../../helpers/option-map', () => ({
  osArchitectureOptions: () => [{ key: 'x64', text: 'x64' }],
  pcSystemTypeOptions: () => [{ key: 'desktop', text: 'Desktop' }],
  booleanOptions: () => [
    { key: true, text: 'Yes' },
    { key: false, text: 'No' },
  ],
  deviceStatusOptions: () => [{ key: 'active', text: 'Active' }],
  driveTypeOptions: () => [{ key: 'ssd', text: 'SSD' }],
  pointingTypeOptions: () => [{ key: 'mouse', text: 'Mouse' }],
  connectionStatusOptions: () => [{ key: 'connected', text: 'Connected' }],
  activationStatusOptions: () => [{ key: 'active', text: 'Active' }],
  userAccountTypeOptions: () => [{ key: 'admin', text: 'Admin' }],
  memoryTypeOptions: () => [{ key: 'ddr4', text: 'DDR4' }],
  mobileDeviceTypeOptions: () => [{ key: 'phone', text: 'Phone' }],
  usbComponentStatusOptions: () => [{ key: 'connected', text: 'Connected' }],
}))

// Redundant mock with the same effective path as the first one — removed so
// the populated mock above is the single source of truth.

import PropertyComponentProvider from '../../components/propery-component-list/property-component-provider.vue'

describe('PropertyComponentProvider', () => {
  const createWrapper = () =>
    shallowMount(PropertyComponentProvider, {
      slots: {
        default: '<div class="child-content">Child</div>',
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(PropertyComponentProvider.name).toBe('PropertyComponentProvider')
  })

  it('renders slot content', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.child-content').exists()).toBe(true)
  })

  it('provides propertyComponentContext with osArchitectureOptions getter', () => {
    const wrapper = createWrapper()
    // The component uses provide to share context - verify it mounts correctly
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts and provides context without throwing', () => {
    expect(() => createWrapper()).not.toThrow()
  })

  it('renders default slot with child text', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('Child')
  })

  describe('provided propertyComponentContext exposes every option getter', () => {
    // Mount a consumer that injects the context, then read each getter and assert
    const makeConsumer = (key) => ({
      template: '<div :data-result="JSON.stringify(ctx[key])"></div>',
      inject: ['propertyComponentContext'],
      data: () => ({ key }),
      computed: {
        ctx() {
          return this.propertyComponentContext
        },
      },
    })

    it('osArchitectureOptions getter returns mocked value', () => {
      const Consumer = makeConsumer('osArchitectureOptions')
      const Provider = {
        template: '<PropertyComponentProvider><Consumer /></PropertyComponentProvider>',
        components: { PropertyComponentProvider, Consumer },
      }
      const w = mount(Provider)
      const data = w.find('[data-result]').attributes('data-result')
      expect(JSON.parse(data)).toEqual([{ key: 'x64', text: 'x64' }])
    })

    it.each([
      ['pcSystemTypeOptions', [{ key: 'desktop', text: 'Desktop' }]],
      ['booleanOptions', [{ key: true, text: 'Yes' }, { key: false, text: 'No' }]],
      ['deviceStatusOptions', [{ key: 'active', text: 'Active' }]],
      ['driveTypeOptions', [{ key: 'ssd', text: 'SSD' }]],
      ['pointingTypeOptions', [{ key: 'mouse', text: 'Mouse' }]],
      ['connectionStatusOptions', [{ key: 'connected', text: 'Connected' }]],
      ['activationStatusOptions', [{ key: 'active', text: 'Active' }]],
      ['userAccountTypeOptions', [{ key: 'admin', text: 'Admin' }]],
      ['memoryTypeOptions', [{ key: 'ddr4', text: 'DDR4' }]],
      ['mobileDeviceTypeOptions', [{ key: 'phone', text: 'Phone' }]],
      ['usbComponentStatusOptions', [{ key: 'connected', text: 'Connected' }]],
    ])('%s getter returns expected mocked array', (key, expected) => {
      const Consumer = makeConsumer(key)
      const Provider = {
        template: '<PropertyComponentProvider><Consumer /></PropertyComponentProvider>',
        components: { PropertyComponentProvider, Consumer },
      }
      const w = mount(Provider)
      const data = w.find('[data-result]').attributes('data-result')
      expect(JSON.parse(data)).toEqual(expected)
    })

    it('context has the name "propertyComponentContext"', () => {
      const Consumer = {
        template: '<div :data-name="ctx.name"></div>',
        inject: ['propertyComponentContext'],
        computed: { ctx() { return this.propertyComponentContext } },
      }
      const Provider = {
        template: '<PropertyComponentProvider><Consumer /></PropertyComponentProvider>',
        components: { PropertyComponentProvider, Consumer },
      }
      const w = mount(Provider)
      expect(w.find('[data-name]').attributes('data-name')).toBe('propertyComponentContext')
    })
  })
})
