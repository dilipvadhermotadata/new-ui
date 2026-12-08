import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({ useModules: () => ({ getModuleRoute: vi.fn(() => '/x') }) }))

const mockReplace = vi.fn()
const routeState = { query: {} }
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ replace: mockReplace }),
    useRoute: () => routeState,
  }
})

vi.mock('../agent-tab.vue', () => ({
  default: { name: 'AgentTab', template: '<div class="stub-AgentTab" />', props: ['searchTitle', 'dashboardModuleName', 'defaultQualifications', 'backLink'] },
}))
vi.mock('../team-tab.vue', () => ({
  default: { name: 'TeamTab', template: '<div class="stub-TeamTab" />', props: ['searchTitle', 'dashboardModuleName', 'defaultQualifications', 'backLink'] },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AiStudio from '../ai-studio.vue'

const stubs = {
  AdminPage: { template: '<div class="stub-AdminPage"><slot /></div>' },
  MTab: { template: '<div class="stub-MTab"><slot /></div>', props: ['activeKey'] },
  MTabPane: { template: '<div class="stub-MTabPane"><slot /><slot name="tab" /></div>' },
  MIcon: { template: '<i />', props: ['name', 'size'] },
}

describe('views/ai-studio/ai-studio.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    routeState.query = {}
    mockReplace.mockClear()
  })

  it('mounts without props', () => {
    const w = shallowMountWithPlugins(AiStudio)
    expect(w.exists()).toBe(true)
  })

  it('accepts custom titles and qualifications', () => {
    const w = shallowMountWithPlugins(AiStudio, {
      props: {
        searchTitle: 'Search agents',
        dashboardModuleName: 'ai-agent',
        defaultQualifications: [],
        backLink: { name: 'admin' },
      },
    })
    expect(w.exists()).toBe(true)
  })

  describe('currentTab computed', () => {
    it('defaults to "agents" when no query tab is set', () => {
      const w = shallowMountWithPlugins(AiStudio)
      expect(w.vm.$.setupState.currentTab).toBe('agents')
    })

    it('returns "teams" when route.query.tab is teams', () => {
      routeState.query = { tab: 'teams' }
      const w = shallowMountWithPlugins(AiStudio)
      expect(w.vm.$.setupState.currentTab).toBe('teams')
    })

    it('falls back to "agents" when route.query.tab is invalid', () => {
      routeState.query = { tab: 'something_else' }
      const w = shallowMountWithPlugins(AiStudio)
      expect(w.vm.$.setupState.currentTab).toBe('agents')
    })

    it('setter calls router.replace with new tab merged into existing query', () => {
      routeState.query = { foo: 'bar' }
      const w = shallowMountWithPlugins(AiStudio)
      w.vm.$.setupState.currentTab = 'teams'
      expect(mockReplace).toHaveBeenCalledWith({ query: { foo: 'bar', tab: 'teams' } })
    })
  })

  describe('tabs computed', () => {
    it('returns two tabs with correct keys', () => {
      const w = shallowMountWithPlugins(AiStudio)
      const tabs = w.vm.$.setupState.tabs
      expect(tabs).toHaveLength(2)
      expect(tabs.map((t) => t.key)).toEqual(['agents', 'teams'])
    })

    it('attaches an icon for each tab', () => {
      const w = shallowMountWithPlugins(AiStudio)
      const tabs = w.vm.$.setupState.tabs
      expect(tabs[0].icon).toBe('agent')
      expect(tabs[1].icon).toBe('users')
    })
  })

  describe('full mount — branch rendering', () => {
    it('renders AgentTab when currentTab is agents (default)', () => {
      const w = mount(AiStudio, { global: { stubs } })
      expect(w.findComponent({ name: 'AgentTab' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'TeamTab' }).exists()).toBe(false)
    })

    it('renders TeamTab when currentTab is teams', () => {
      routeState.query = { tab: 'teams' }
      const w = mount(AiStudio, { global: { stubs } })
      expect(w.findComponent({ name: 'TeamTab' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'AgentTab' }).exists()).toBe(false)
    })

    it('forwards props to AgentTab', () => {
      const w = mount(AiStudio, {
        global: { stubs },
        props: {
          searchTitle: 'Find',
          dashboardModuleName: 'dash',
          defaultQualifications: [{ a: 1 }],
          backLink: { name: 'admin' },
        },
      })
      const agentTab = w.findComponent({ name: 'AgentTab' })
      expect(agentTab.props('searchTitle')).toBe('Find')
      expect(agentTab.props('dashboardModuleName')).toBe('dash')
      expect(agentTab.props('defaultQualifications')).toEqual([{ a: 1 }])
      expect(agentTab.props('backLink')).toEqual({ name: 'admin' })
    })

    it('forwards props to TeamTab', () => {
      routeState.query = { tab: 'teams' }
      const w = mount(AiStudio, {
        global: { stubs },
        props: {
          searchTitle: 'Find teams',
          dashboardModuleName: 'team-dash',
        },
      })
      const teamTab = w.findComponent({ name: 'TeamTab' })
      expect(teamTab.props('searchTitle')).toBe('Find teams')
      expect(teamTab.props('dashboardModuleName')).toBe('team-dash')
    })
  })
})
