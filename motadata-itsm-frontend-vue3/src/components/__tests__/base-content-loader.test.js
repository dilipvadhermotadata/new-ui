import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import FlotoContentLoader from '../_base-content-loader.vue'

const mockStart = vi.fn()
const mockEnd = vi.fn()
const mockIsLoading = vi.fn(() => false)

vi.mock('@/state/loading/module', () => ({
  useLoadingStore: () => ({
    start: mockStart,
    end: mockEnd,
    isLoading: mockIsLoading,
  }),
}))

vi.mock('@utils/id', () => ({
  generateId: () => 'test-unique-id',
}))

describe('FlotoContentLoader', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsLoading.mockReturnValue(false)
  })

  const factory = (props = {}, slots = {}) =>
    shallowMount(FlotoContentLoader, {
      props: { loading: false, ...props },
      slots,
    })

  it('renders without errors', () => {
    const wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default prop values', () => {
    const wrapper = factory()
    expect(wrapper.props('loading')).toBe(false)
    expect(wrapper.props('height')).toBe(300)
    expect(wrapper.props('width')).toBe('100%')
    expect(wrapper.props('classes')).toBe('')
    // mode and transition props were removed in the Vue 3 version
    expect(wrapper.props('skeleton')).toBeUndefined()
  })

  it('registers with loading store on mount when loading is true', () => {
    factory({ loading: true })
    expect(mockStart).toHaveBeenCalledWith('test-unique-id')
  })

  it('does not call loader.start on mount when loading is false', () => {
    factory({ loading: false })
    // The immediate watch fires before onBeforeMount sets uniqueName,
    // so end is called with '' initially. start should never be called.
    expect(mockEnd).toHaveBeenCalled()
    expect(mockStart).not.toHaveBeenCalled()
  })

  it('calls loader.end when loading changes from true to false', async () => {
    const wrapper = factory({ loading: true })
    vi.clearAllMocks()

    await wrapper.setProps({ loading: false })
    expect(mockEnd).toHaveBeenCalledWith('test-unique-id')
  })

  it('calls loader.start when loading changes from false to true', async () => {
    const wrapper = factory({ loading: false })
    vi.clearAllMocks()

    await wrapper.setProps({ loading: true })
    expect(mockStart).toHaveBeenCalledWith('test-unique-id')
  })

  it('shows loading content when isLoading returns true', () => {
    mockIsLoading.mockReturnValue(true)
    const wrapper = factory(
      { loading: true },
      { waiting: '<div class="custom-loader">Loading...</div>' }
    )
    expect(wrapper.text()).toContain('Loading...')
  })

  it('shows default slot content when isLoading returns false', () => {
    mockIsLoading.mockReturnValue(false)
    const wrapper = factory(
      { loading: false },
      { default: '<div>Real Content</div>' }
    )
    expect(wrapper.text()).toContain('Real Content')
  })

  it('generates uniqueName on beforeMount', () => {
    const wrapper = factory()
    expect(wrapper.vm.uniqueName).toBe('test-unique-id')
  })

  it('applies custom classes', () => {
    mockIsLoading.mockReturnValue(false)
    const wrapper = factory({ loading: false, classes: 'my-custom-class' })
    expect(wrapper.find('.my-custom-class').exists()).toBe(true)
  })
})
