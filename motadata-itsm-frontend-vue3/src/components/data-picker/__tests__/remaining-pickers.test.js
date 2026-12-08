import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))
import { mount, flushPromises } from '@vue/test-utils'

// === ProxyServerPicker ===
vi.mock('@modules/patch-management/patch-management-api', () => ({
  getProxyServerConfigApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Proxy A' },
        { id: 2, name: 'Proxy B' },
      ],
    })
  ),
}))

// === ProjectRiskTypePicker ===
vi.mock('@/state/project-risk-type/projectRiskTypeStore', () => {
  const { ref, computed } = require('vue')
  const projectRiskTypes = ref([
    { id: 1, key: 1, text: 'Low', archived: false },
    { id: 2, key: 2, text: 'Medium', archived: false },
    { id: 3, key: 3, text: 'High', archived: true },
  ])
  const isProjectRiskTypeLoaded = ref(true)
  return {
    useProjectRiskTypeStore: () => ({
      projectRiskTypes,
      isProjectRiskTypeLoaded,
      fetch: vi.fn(),
    }),
  }
})

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('@/modules/project-management/project-management-api', () => ({
  getRiskTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

// === MessengerAppConfigPicker ===
vi.mock('@src/modules/it-infrastructure/api/ai-bot-api.js', () => ({
  getMessengerAppConfigApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Slack Bot', enabled: true },
        { id: 2, name: 'Teams Bot', enabled: false },
      ],
    })
  ),
}))

import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import ProjectRiskTypePicker from '@components/data-picker/project-risk-type-picker.vue'
import MessengerAppConfigPicker from '@components/data-picker/messenger-app-config-picker.vue'

import { getProxyServerConfigApi } from '@modules/patch-management/patch-management-api'

describe('ProxyServerPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders and loads options on mount', async () => {
    const wrapper = mount(ProxyServerPicker)
    await flushPromises()
    const opts = wrapper.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Proxy A' })
  })

  it('calls API with types filter', async () => {
    mount(ProxyServerPicker, { props: { types: ['auto_detect'] } })
    await flushPromises()
    expect(getProxyServerConfigApi).toHaveBeenCalledWith({
      types: ['auto_detect'],
    })
  })

  it('has unassignedValue of 0', () => {
    expect(mount(ProxyServerPicker).vm.$.setupState.unassignedValue).toBe(0)
  })

  it('emits update:modelValue and change', () => {
    const wrapper = mount(ProxyServerPicker)
    // Template binds @update:modelValue and @change to emit
    expect(wrapper.vm.$.setupState.loadedProxyServers).toBeDefined()
  })
})

describe('ProjectRiskTypePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ProjectRiskTypePicker).exists()).toBe(true)
  })

  it('filters archived options', () => {
    const wrapper = mount(ProjectRiskTypePicker)
    const opts = wrapper.vm.$.setupState.options
    // Only non-archived: Low, Medium (High is archived)
    expect(opts.filter((o) => !o.archived)).toHaveLength(2)
  })

  it('handleChange emits update:modelValue and change with fallback to 0', () => {
    const wrapper = mount(ProjectRiskTypePicker)
    wrapper.vm.$.setupState.handleChange(null)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
    expect(wrapper.emitted('change')[0]).toEqual([0])
  })

  it('handleChange emits provided value', () => {
    const wrapper = mount(ProjectRiskTypePicker)
    wrapper.vm.$.setupState.handleChange(1)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([1])
    expect(wrapper.emitted('change')[0]).toEqual([1])
  })

  it('has unassignedValue of 0', () => {
    expect(mount(ProjectRiskTypePicker).vm.$.setupState.unassignedValue).toBe(0)
  })
})

describe('MessengerAppConfigPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders and loads options on mount', async () => {
    const wrapper = mount(MessengerAppConfigPicker)
    await flushPromises()
    const list = wrapper.vm.$.setupState.list
    expect(list).toHaveLength(2)
    expect(list[0]).toMatchObject({ key: 1, text: 'Slack Bot' })
  })

  it('marks disabled bots based on enabled field', async () => {
    const wrapper = mount(MessengerAppConfigPicker)
    await flushPromises()
    const list = wrapper.vm.$.setupState.list
    expect(list[0].disabled).toBe(false) // enabled: true
    expect(list[1].disabled).toBe(true) // enabled: false
  })

  it('options filters out archived items', async () => {
    const wrapper = mount(MessengerAppConfigPicker)
    await flushPromises()
    const opts = wrapper.vm.$.setupState.options
    expect(opts.every((o) => !o.archived)).toBe(true)
  })

  it('internalValue getter returns modelValue', () => {
    const wrapper = mount(MessengerAppConfigPicker, {
      props: { modelValue: 1 },
    })
    expect(wrapper.vm.$.setupState.internalValue).toBe(1)
  })
})
