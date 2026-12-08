// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

vi.mock('../import-filter-drawer.vue', () => ({
  // Lets defineAsyncComponent unwrap the default export
  __esModule: true,
  default: {
    name: 'ImportFilterDrawer',
    props: ['open', 'type', 'initialState', 'importFn'],
    emits: ['hide'],
    template: '<div class="drawer" />',
  },
}))

import ImportFilter from '../import-filter.vue'

const stubs = {
  MButton: { name: 'MButton', props: ['loading'], template: '<button><slot /></button>' },
  FlotoAnchorLink: { name: 'FlotoAnchorLink', template: '<a class="file-name"><slot /></a>' },
}

const applyFn = vi.fn(() => Promise.resolve())

const mountFilter = (props = {}) =>
  mount(ImportFilter, { props: { type: 'endpoint', applyFn, ...props }, global: { stubs } })

const drawer = (wrapper) => wrapper.findComponent({ name: 'ImportFilterDrawer' })
// The drawer is an async component, so it renders a few ticks after the first open
const openDrawer = async (wrapper, selector) => {
  await wrapper.find(selector).trigger('click')
  await flushPromises()
}
const applied = { fileName: 'hosts.csv', qualifications: [], state: { fileType: 'csv' } }

describe('ImportFilter', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the Import button and no file name until something is imported', () => {
    const wrapper = mountFilter()
    expect(wrapper.find('#import-filter-btn').text()).toBe('import')
    expect(wrapper.find('#import-filter-applied').exists()).toBe(false)
  })

  it('does not mount the drawer until it is first opened', () => {
    const wrapper = mountFilter()
    expect(drawer(wrapper).exists()).toBe(false)
  })

  it('opens the drawer from the Import button', async () => {
    const wrapper = mountFilter()

    await openDrawer(wrapper, '#import-filter-btn')

    expect(drawer(wrapper).props('open')).toBe(true)
    expect(drawer(wrapper).props('type')).toBe('endpoint')
  })

  it('keeps the drawer mounted but closed on hide', async () => {
    const wrapper = mountFilter()
    await openDrawer(wrapper, '#import-filter-btn')

    drawer(wrapper).vm.$emit('hide')
    await nextTick()

    expect(drawer(wrapper).props('open')).toBe(false)
  })

  it('hands the drawer the apply function so it can wait for the list', async () => {
    const wrapper = mountFilter()
    await openDrawer(wrapper, '#import-filter-btn')
    expect(drawer(wrapper).props('importFn')).toBe(applyFn)
  })

  it('replaces the button with the file name once imported', () => {
    const wrapper = mountFilter({ modelValue: applied })
    expect(wrapper.find('#import-filter-btn').exists()).toBe(false)
    expect(wrapper.find('.file-name').text()).toBe('hosts.csv')
  })

  it('reopens the drawer with the applied state when the file name is clicked', async () => {
    const wrapper = mountFilter({ modelValue: applied })
    await openDrawer(wrapper, '.file-name')

    expect(drawer(wrapper).props('open')).toBe(true)
    expect(drawer(wrapper).props('initialState')).toEqual(applied.state)
  })

  it('cancels the import when the clear button is clicked', async () => {
    const wrapper = mountFilter({ modelValue: applied })
    await wrapper.find('#import-filter-clear').trigger('click')

    expect(applyFn).toHaveBeenCalledWith(null)
    expect(drawer(wrapper).exists()).toBe(false)
  })

  it('shows a loader on the clear button until the list has reloaded', async () => {
    let finishLoading
    applyFn.mockImplementationOnce(() => new Promise((resolve) => (finishLoading = resolve)))
    const wrapper = mountFilter({ modelValue: applied })
    const clearButton = () => wrapper.findAllComponents({ name: 'MButton' })[0]

    await wrapper.find('#import-filter-clear').trigger('click')
    expect(clearButton().props('loading')).toBe(true)

    finishLoading()
    await flushPromises()
    expect(clearButton().props('loading')).toBe(false)
  })
})
