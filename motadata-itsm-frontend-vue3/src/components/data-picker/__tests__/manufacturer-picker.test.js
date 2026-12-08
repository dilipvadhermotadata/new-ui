import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import ManufacturerPicker from '../manufacturer-picker.vue'

const loadManufacturerPage = vi.fn()
const resolveManufacturers = vi.fn()
const searchManufacturers = vi.fn()

vi.mock('@/state/manufacturer/helpers', () => ({
  useManufacturerMethods: () => ({
    loadManufacturerPage,
    resolveManufacturers,
    searchManufacturers,
  }),
}))

describe('ManufacturerPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    loadManufacturerPage.mockResolvedValue([{ id: 1, text: 'M1' }])
    resolveManufacturers.mockImplementation((ids) =>
      Promise.resolve(ids.map((id) => ({ id, text: `M${id}` })))
    )
    searchManufacturers.mockResolvedValue({ items: [] })
  })

  const wrap = (props = {}, attrs = {}) => mount(ManufacturerPicker, { props, attrs })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('transformManufacturer maps items correctly', () => {
    const wrapper = wrap()
    const transform = wrapper.vm.$.setupState.transformManufacturer
    const result = transform({
      items: [
        { id: 10, text: 'Lenovo', extra: 'x' },
        { id: 20, text: 'Asus' },
      ],
    })
    expect(result).toEqual([
      { text: 'Lenovo', key: 10 },
      { text: 'Asus', key: 20 },
    ])
  })

  it('searchManufacturer fetches by ids when modelValue set and not dirty', async () => {
    const wrapper = wrap({ modelValue: 5 })
    const searchFn = wrapper.vm.$.setupState.searchManufacturer
    await searchFn('', [])
    expect(resolveManufacturers).toHaveBeenCalledWith([5])
  })

  it('searchManufacturer fetches by name when dirty', async () => {
    const wrapper = wrap({ modelValue: 5 })
    const state = wrapper.vm.$.setupState
    state.isDirty = true
    await state.searchManufacturer('Dell', [{ text: 'HP' }])
    expect(searchManufacturers).toHaveBeenCalledWith(
      { displayName: 'Dell', selectedName: ['HP'] },
      100
    )
  })

  // `additional-options` are parent-injected synthetic entries (not catalog rows), so they
  // must be excluded from both the selectedName list and the fetch-by-id. Mirrors VendorPicker.
  describe('additional-options', () => {
    const additionalOptions = { 'additional-options': [{ text: 'Variable', key: -1 }] }

    it('keeps additional-option names out of selectedName', async () => {
      const wrapper = wrap({}, additionalOptions)
      await wrapper.vm.$.setupState.searchManufacturer('Dell', [
        { text: 'HP' },
        { text: 'Variable' },
      ])
      expect(searchManufacturers).toHaveBeenCalledWith(
        { displayName: 'Dell', selectedName: ['HP'] },
        100
      )
    })

    it('still fetches the real ids alongside an additional-option', async () => {
      const wrapper = wrap({ modelValue: [-1, 5] }, additionalOptions)
      await wrapper.vm.$.setupState.searchManufacturer('', [])
      expect(resolveManufacturers).toHaveBeenCalledWith([5])
    })

    it('skips fetch-by-id when the value is only additional-options', async () => {
      const wrapper = wrap({ modelValue: -1 }, additionalOptions)
      await wrapper.vm.$.setupState.searchManufacturer('', [])
      expect(resolveManufacturers).not.toHaveBeenCalled()
      expect(loadManufacturerPage).toHaveBeenCalledTimes(1)
    })
  })

  it('handleChange emits change with 0 when event is falsy', () => {
    const wrapper = wrap()
    wrapper.vm.$.setupState.handleChange(null)
    expect(wrapper.emitted('change')[0]).toEqual([0])
  })
})
