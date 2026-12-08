import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/composables/useCurrentModule', () => ({
  useCurrentModule: () => 'request',
}))

vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({
    statuses: {
      value: {
        request: [
          { key: 1, systemName: 'Open', color: '#00ff00' },
          { key: 2, systemName: 'Closed', color: '#ff0000' },
        ],
      },
    },
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((module, routeName, opts) => ({
      name: `${module}.${routeName}`,
      ...opts,
    })),
    getRoute: vi.fn((routeName, opts) => ({ name: routeName, ...opts })),
  }),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div />' },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `date-${v}`),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import RequestItem from '../request-item.vue'

const defaultItem = {
  id: 10,
  name: 'Request #10',
  subject: 'Need help',
  statusId: 1,
  createdAt: 1700000000000,
}

const stubs = {
  ResourceListTitle: true,
  FlotoStatusPicker: true,
}

function mountComponent(item = defaultItem, moduleName = 'request') {
  return shallowMount(RequestItem, {
    props: { item, moduleName },
    global: { stubs },
  })
}

describe('RequestItem', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('component name is RequestItem', () => {
    expect(mountComponent().vm.$options.name).toBe('RequestItem')
  })

  it('color computed returns correct color for matching statusId', () => {
    const wrapper = mountComponent({ ...defaultItem, statusId: 1 })
    expect(wrapper.vm.color).toBe('#00ff00')
  })

  it('color computed returns second status color', () => {
    const wrapper = mountComponent({ ...defaultItem, statusId: 2 })
    expect(wrapper.vm.color).toBe('#ff0000')
  })

  it('color returns undefined when status not found', () => {
    const wrapper = mountComponent({ ...defaultItem, statusId: 999 })
    expect(wrapper.vm.color).toBeUndefined()
  })

  it('color returns undefined when module has no statuses', () => {
    const wrapper = mountComponent(defaultItem, 'unknown_module')
    expect(wrapper.vm.color).toBeUndefined()
  })

  it('formatDatetime returns formatted string', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.formatDatetime(1700000000000)).toBe('date-1700000000000')
  })

  it('renders FlotoStatusPicker stub', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(true)
  })

  it('renders ResourceListTitle stub', () => {
    const wrapper = mountComponent()
    expect(wrapper.findComponent({ name: 'ResourceListTitle' }).exists()).toBe(true)
  })

  it('accepts required item prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$props.item).toEqual(defaultItem)
  })

  it('accepts required moduleName prop', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$props.moduleName).toBe('request')
  })
})
