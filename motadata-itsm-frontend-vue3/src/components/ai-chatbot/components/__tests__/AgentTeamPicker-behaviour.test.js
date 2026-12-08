import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, computed } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'

const ctl = vi.hoisted(() => ({
  portal: false,
  favAgents: [],
  favTeams: [],
  update: null,
  error: null,
  hide: null,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${p.count}` : k), tc: (k) => k }),
}))

const agents = ref([])
const teams = ref([])

vi.mock('../../composables/useAiChat', () => ({
  useAiChat: () => ({ agents, teams, ensureComponents: vi.fn().mockResolvedValue({}) }),
}))

vi.mock('@/modules/ai-management/ai-management-api', () => ({
  buildSecureImageUrl: vi.fn((r) => `/secure/${r}`),
}))

vi.mock('@/constants', () => ({
  default: { AI_AGENT: 'ai_agent', AI_TEAM: 'ai_team' },
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    favouriteItems: computed(() => (mod) => (mod === 'ai_agent' ? ctl.favAgents : ctl.favTeams)),
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: (...a) => ctl.update(...a),
  }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: (...a) => ctl.error(...a) }),
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: () => ({ isPortalLogin: computed(() => ctl.portal) }),
}))

import AgentTeamPicker from '../AgentTeamPicker.vue'

const A1 = { uuid: 'a1', id: 1, name: 'Bot One' }
const A2 = { uuid: 'a2', id: 2, name: 'Bot Two', avatar: 'http://x/y.png' }
const T1 = { uuid: 't1', id: 10, name: 'Team One', iconAttachment: { refFileName: 'f.png' } }
const T2 = { uuid: 't2', id: 20, name: 'Team Two' }

const wrappers = []
const hideSpy = vi.fn()

function mountCmp(props = {}) {
  const w = mount(AgentTeamPicker, {
    props: { modelValue: null, selectedType: null, ...props },
    global: {
      stubs: {
        MPopover: slotStub('MPopover', {
          slotProps: { trigger: { toggle: vi.fn() }, content: { hide: hideSpy } },
        }),
        MModal: slotStub('MModal'),
        MTab: slotStub('MTab'),
        MTabPane: slotStub('MTabPane'),
      },
    },
  })
  wrappers.push(w)
  return w
}

const popoverText = (w) => w.find('[data-slot="content"]').text()
const lastEmit = (w, name) => w.emitted(name)?.at(-1)

beforeEach(() => {
  vi.useFakeTimers()
  ctl.portal = false
  ctl.favAgents = []
  ctl.favTeams = []
  ctl.update = vi.fn().mockResolvedValue(undefined)
  ctl.error = vi.fn()
  hideSpy.mockClear()
  agents.value = [A1, A2]
  teams.value = [T1, T2]
})

afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
})

describe('AgentTeamPicker auto-select ladder', () => {
  const cases = [
    ['portal login picks the first team', { portal: true, fa: [2], ft: [20] }, 't1', 'team'],
    ['a starred team wins over a starred agent', { fa: [2], ft: [20] }, 't2', 'team'],
    ['a starred agent beats the first team', { fa: [2], ft: [] }, 'a2', 'agent'],
    ['falls back to the first team', {}, 't1', 'team'],
    ['falls back to the first agent when no teams', { noTeams: true }, 'a1', 'agent'],
  ]

  it.each(cases)('%s', async (_n, cfg, uuid, type) => {
    ctl.portal = !!cfg.portal
    ctl.favAgents = cfg.fa || []
    ctl.favTeams = cfg.ft || []
    if (cfg.noTeams) teams.value = []
    const w = mountCmp()
    await flushPromises()
    expect(lastEmit(w, 'update:modelValue')).toEqual([uuid])
    expect(lastEmit(w, 'update:selectedType')).toEqual([type])
    expect(lastEmit(w, 'change')[0]).toMatchObject({ uuid, type })
  })

  it('portal login with no teams selects nothing', async () => {
    ctl.portal = true
    teams.value = []
    const w = mountCmp()
    await flushPromises()
    expect(w.emitted('change')).toBeUndefined()
  })

  it('does not auto-select when a value is already set', async () => {
    const w = mountCmp({ modelValue: 'a1', selectedType: 'agent' })
    await flushPromises()
    expect(w.emitted('change')).toBeUndefined()
  })

  it('selects nothing when there are no agents or teams', async () => {
    agents.value = []
    teams.value = []
    const w = mountCmp()
    await flushPromises()
    expect(w.emitted('change')).toBeUndefined()
  })
})

describe('AgentTeamPicker popover list', () => {
  it('shows the selected item name and selecting another emits change and hides', async () => {
    const w = mountCmp({ modelValue: 't1', selectedType: 'team' })
    await flushPromises()
    expect(w.text()).toContain('Team One')
    const rows = w.findAll('.cursor-pointer.rounded-lg')
    const agentRow = rows.find((r) => r.text().includes('Bot One'))
    await agentRow.trigger('click')
    expect(lastEmit(w, 'change')[0]).toMatchObject({ uuid: 'a1', type: 'agent', item: A1 })
    expect(hideSpy).toHaveBeenCalled()
  })

  it('re-clicking the selected item only hides the picker', async () => {
    const w = mountCmp({ modelValue: 't1', selectedType: 'team' })
    await flushPromises()
    const row = w.findAll('.cursor-pointer.rounded-lg').find((r) => r.text().includes('Team One'))
    await row.trigger('click')
    expect(w.emitted('change')).toBeUndefined()
    expect(hideSpy).toHaveBeenCalled()
  })

  it('shows only favourites in the list and a team icon for the selected team', async () => {
    ctl.favTeams = [20]
    ctl.favAgents = [2]
    const w = mountCmp({ modelValue: 'a1', selectedType: 'agent' })
    await flushPromises()
    const text = popoverText(w)
    expect(text).toContain('Team Two')
    expect(text).not.toContain('Team One')
    expect(text).toContain('Bot Two')
    expect(text).not.toContain('Bot One')
  })

  it('offers the explore-more row and opens the modal after the delay', async () => {
    const w = mountCmp()
    await flushPromises()
    const explore = w
      .findAll('.cursor-pointer')
      .find((r) => r.text().includes('explore_more_agents_and_teams'))
    await explore.trigger('click')
    expect(hideSpy).toHaveBeenCalled()
    expect(w.vm.$.setupState.isModalOpen).toBe(false)
    vi.advanceTimersByTime(200)
    await flushPromises()
    expect(w.vm.$.setupState.isModalOpen).toBe(true)
  })

  it('hides the explore-more row when each list has at most one item', async () => {
    agents.value = [A1]
    teams.value = [T1]
    const w = mountCmp()
    await flushPromises()
    expect(w.text()).not.toContain('explore_more_agents_and_teams')
  })
})

describe('AgentTeamPicker explore modal', () => {
  async function openModal(w) {
    w.vm.$.setupState.isModalOpen = true
    await flushPromises()
  }

  it('selectFromModal emits for the active tab and closes the modal', async () => {
    const w = mountCmp()
    await flushPromises()
    await openModal(w)
    const cards = w.findAll('.grid-cols-3 > div')
    await cards[1].trigger('click')
    expect(lastEmit(w, 'change')[0]).toMatchObject({ uuid: 't2', type: 'team' })
    expect(w.vm.$.setupState.isModalOpen).toBe(false)
  })

  it('lists agents on the agent tab and shows the empty state with no items', async () => {
    const w = mountCmp()
    await flushPromises()
    await openModal(w)
    w.vm.$.setupState.modalActiveTab = 'agent'
    await flushPromises()
    expect(w.findAll('.grid-cols-3 > div').length).toBe(2)
    expect(w.find('img[src="http://x/y.png"]').exists()).toBe(true)
    agents.value = []
    await flushPromises()
    expect(w.text()).toContain('no_agents_available')
    w.vm.$.setupState.modalActiveTab = 'team'
    teams.value = []
    await flushPromises()
    expect(w.text()).toContain('no_teams_available')
  })

  it('falls back to the icon when an avatar image fails to load', async () => {
    const w = mountCmp()
    await flushPromises()
    await openModal(w)
    const img = w.find('.grid-cols-3 img')
    expect(img.attributes('src')).toBe('/secure/f.png')
    await img.trigger('error')
    expect(w.find('.grid-cols-3 img').exists()).toBe(false)
  })
})

describe('AgentTeamPicker favourites', () => {
  async function star(w, index) {
    w.vm.$.setupState.isModalOpen = true
    await flushPromises()
    await w.findAll('.grid-cols-3 > div')[index].find('.absolute.top-2').trigger('click')
    await flushPromises()
  }

  it('adds a favourite without selecting the card', async () => {
    ctl.favTeams = [10]
    const w = mountCmp({ modelValue: 't1', selectedType: 'team' })
    await flushPromises()
    await star(w, 1)
    expect(ctl.update).toHaveBeenCalledWith({
      moduleName: 'ai_team',
      favouriteItems: [10, 20],
    })
    expect(w.emitted('change')).toBeUndefined()
  })

  it('removes an existing favourite', async () => {
    ctl.favTeams = [10, 20]
    const w = mountCmp({ modelValue: 't1', selectedType: 'team' })
    await flushPromises()
    await star(w, 0)
    expect(ctl.update).toHaveBeenCalledWith({ moduleName: 'ai_team', favouriteItems: [20] })
  })

  it('uses the agent module name on the agent tab', async () => {
    const w = mountCmp({ modelValue: 't1', selectedType: 'team' })
    await flushPromises()
    w.vm.$.setupState.modalActiveTab = 'agent'
    await star(w, 0)
    expect(ctl.update).toHaveBeenCalledWith({ moduleName: 'ai_agent', favouriteItems: [1] })
  })

  it('refuses a sixth favourite and notifies', async () => {
    ctl.favAgents = [101, 102, 103, 104, 105]
    const w = mountCmp({ modelValue: 't1', selectedType: 'team' })
    await flushPromises()
    w.vm.$.setupState.modalActiveTab = 'agent'
    await star(w, 0)
    expect(ctl.update).not.toHaveBeenCalled()
    expect(ctl.error).toHaveBeenCalledWith({
      message: 'max_actions_message',
      description: 'max_actions_description:5',
    })
  })
})

describe('AgentTeamPicker search', () => {
  it('filters displayed teams and agents by name or description', async () => {
    teams.value = [T1, { ...T2, description: 'payroll' }]
    const w = mountCmp({ modelValue: 't1', selectedType: 'team' })
    await flushPromises()
    w.vm.$.setupState.searchQuery = 'PAYROLL'
    await flushPromises()
    expect(popoverText(w)).toContain('Team Two')
    expect(popoverText(w)).not.toContain('Team One')
    expect(popoverText(w)).not.toContain('Bot One')
    w.vm.$.setupState.searchQuery = 'bot'
    await flushPromises()
    expect(popoverText(w)).toContain('Bot One')
    expect(popoverText(w)).toContain('Bot Two')
  })
})
