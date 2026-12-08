import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() } }))
vi.mock('@/modules/asset-management/helpers/option-map', () => ({
  agentOsPlatformOptions: vi.fn(() => [{ key: 'windows', text: 'Windows' }]),
}))
vi.mock('@/modules/computer/helpers/options-map', () => ({
  architectureOptions: vi.fn(() => [{ key: 'x64', text: 'x64' }]),
}))
vi.mock('@/modules/asset-management/api/agent-build-api', () => ({
  getAgentBuildApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))
vi.mock('@/modules/asset-management/components/discovery-component/agent-build-form.vue', () => ({
  default: { name: 'AgentBuildForm', template: '<span/>' },
}))

import AgentBuildList from '@/modules/asset-management/components/discovery-component/agent-build-list.vue'

describe('AgentBuildList', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(AgentBuildList, {
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('checkIsBuildExist returns falsy for empty build array', () => {
    const item = { discovery: [{ build: [] }] }
    expect(wrapper.vm.checkIsBuildExist('discovery', item)).toBeFalsy()
  })

  it('checkIsBuildExist returns truthy when build exists', () => {
    const item = { discovery: [{ build: [{ name: 'build.msi' }] }] }
    expect(wrapper.vm.checkIsBuildExist('discovery', item)).toBeTruthy()
  })

  it('getVersion returns version from item', () => {
    const item = { discovery: [{ version: '1.0.0' }] }
    expect(wrapper.vm.getVersion('discovery', item)).toBe('1.0.0')
  })

  it('agentBuildUpdated defaults to false', () => {
    expect(wrapper.vm.agentBuildUpdated).toBe(false)
  })

  it('tableColumns has 4 columns', () => {
    expect(wrapper.vm.tableColumns).toHaveLength(4)
  })

  it('getAgentBuild calls getAgentBuildApi', async () => {
    const { getAgentBuildApi } = await import('@/modules/asset-management/api/agent-build-api')
    await wrapper.vm.getAgentBuild(10, 0)
    expect(getAgentBuildApi).toHaveBeenCalled()
  })
})

import { mount } from '@vue/test-utils'
import { h } from 'vue'
import emitter from '@/utils/emitter'

describe('AgentBuildList slots and events', () => {
  const edit = vi.fn()
  const cancel = vi.fn()
  const resetForm = vi.fn()
  let item
  const Crud = {
    name: 'FlotoCrudContainer',
    methods: { refresh: vi.fn() },
    render() {
      const s = this.$slots
      return h('div', [
        s['form-header']?.(),
        s['form-items']?.({ item, resetForm }),
        s['form-actions']?.({ item, cancel }),
        ...['platform', 'arch', 'discovery', 'actions'].map((k) => s[k]?.({ item, edit })),
      ])
    },
  }
  const mountIt = () =>
    mount(AgentBuildList, {
      global: {
        stubs: {
          FlotoCrudContainer: Crud,
          FlotoAnchorLink: {
            emits: ['click'],
            template: '<a class="lnk" @click="$emit(\'click\')"><slot /></a>',
          },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
          AgentBuildForm: { name: 'AgentBuildForm', props: ['currentAgent'], template: '<i />' },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    item = { platform: 'windows', arch: 'x64', discovery: [{ version: '2.0', build: [1] }] }
  })

  it('renders resolved platform, arch text and build version', () => {
    const w = mountIt()
    expect(w.text()).toContain('Windows')
    expect(w.text()).toContain('x64')
    expect(w.text()).toContain('2.0')
    expect(w.text()).toContain('edit_agent_build')
    expect(w.findComponent({ name: 'AgentBuildForm' }).props('currentAgent')).toBe('windows-x64')
  })

  it('renders placeholders when no platform, arch or build', () => {
    item = { discovery: [] }
    const w = mountIt()
    expect(w.text().split('---').length - 1).toBe(2)
  })

  it('anchor and edit button invoke edit, done button invokes cancel', async () => {
    const w = mountIt()
    await w.findAll('.lnk')[0].trigger('click')
    expect(edit).toHaveBeenCalledTimes(1)
    const buttons = w.findAll('button')
    await buttons[0].trigger('click')
    expect(cancel).toHaveBeenCalled()
    await buttons[1].trigger('click')
    expect(edit).toHaveBeenCalledTimes(2)
  })

  it('refreshes list on form hide only after agent build updated event', async () => {
    const w = mountIt()
    const handler = emitter.on.mock.calls.find((c) => c[0] === 'app:agent.build.updated')[1]
    const spy = vi.fn()
    w.vm.$.setupState.list = { refresh: spy }
    w.vm.handleFormHide()
    expect(spy).not.toHaveBeenCalled()
    handler()
    expect(w.vm.agentBuildUpdated).toBe(true)
    w.vm.handleFormHide()
    expect(spy).toHaveBeenCalledTimes(1)
    expect(w.vm.agentBuildUpdated).toBe(false)
    w.vm.refresh()
    expect(spy).toHaveBeenCalledTimes(2)
  })
})
