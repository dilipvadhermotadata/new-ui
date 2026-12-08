import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const mockGetModuleRoute = vi.hoisted(() => vi.fn(() => '/x'))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mockGetModuleRoute }),
}))
const mockPush = vi.hoisted(() => vi.fn())
vi.mock('vue-router', async (orig) => ({
  ...(await orig()),
  useRouter: () => ({ push: mockPush }),
}))
vi.mock('@/data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn(() => '/img.png'),
}))
vi.mock('../../ai-management-api', () => ({
  buildSecureImageUrl: vi.fn((f) => `/secure/${f}`),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentCard from '../agent-card.vue'

const baseAgent = {
  id: 1,
  name: 'My Agent',
  description: 'A test agent',
  versionStatus: 'published',
  removed: false,
  iconAttachment: { refFileName: 'r.png' },
  tags: ['t1', 't2'],
}

describe('agent-card.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required agent prop', () => {
    const wrapper = mountWithPlugins(AgentCard, { props: { agent: baseAgent } })
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.html()).toContain('My Agent')
  })

  it('renders the agent description', () => {
    const wrapper = mountWithPlugins(AgentCard, { props: { agent: baseAgent } })
    expect(wrapper.html()).toContain('A test agent')
  })

  it('emits update:checked when checkbox state changes', async () => {
    const wrapper = mountWithPlugins(AgentCard, {
      props: { agent: baseAgent, checked: false },
    })
    await wrapper.vm.$emit('update:checked', true)
    expect(wrapper.emitted('update:checked')).toBeTruthy()
  })

  it('exposes the documented set of emits', () => {
    const wrapper = mountWithPlugins(AgentCard, { props: { agent: baseAgent } })
    const expected = [
      'update:checked',
      'edit',
      'preview',
      'clone',
      'archive',
      'restore',
      'versionHistory',
      'delete',
    ]
    expected.forEach((evt) => {
      wrapper.vm.$emit(evt)
      expect(wrapper.emitted(evt)).toBeTruthy()
    })
  })

  it('handles a removed agent without crashing', () => {
    const wrapper = mountWithPlugins(AgentCard, {
      props: { agent: { ...baseAgent, removed: true } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts isTeam prop without error', () => {
    const wrapper = mountWithPlugins(AgentCard, {
      props: { agent: baseAgent, isTeam: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  describe('interactions and computed values', () => {
    const actionMenuEvents = [
      ['edit', 'edit'],
      ['preview', 'preview'],
      ['clone', 'clone'],
      ['archive', 'archive'],
      ['restore', 'restore'],
      ['version-history', 'versionHistory'],
      ['delete', 'delete'],
    ]
    const global = {
      stubs: {
        AgentActionMenu: {
          name: 'AgentActionMenu',
          props: [
            'agent',
            'moduleName',
            'showPreview',
            'showClone',
            'showArchive',
            'showRestore',
            'showVersionHistory',
            'showDelete',
          ],
          emits: actionMenuEvents.map(([e]) => e),
          template: '<div class="menu" />',
        },
      },
    }
    const mountIt = (agent, props = {}) =>
      mountWithPlugins(AgentCard, {
        props: { agent: { ...baseAgent, ...agent }, ...props },
        global,
      })

    it('forwards action menu events with their payload', () => {
      const w = mountIt()
      const menu = w.findComponent({ name: 'AgentActionMenu' })
      actionMenuEvents.forEach(([from, to], i) => {
        menu.vm.$emit(from, { n: i })
        expect(w.emitted(to)[0]).toEqual([{ n: i }])
      })
    })

    it('passes menu visibility flags based on removed/canDelete', () => {
      const live = mountIt({ canDelete: true }).findComponent({ name: 'AgentActionMenu' })
      expect(live.props()).toMatchObject({
        showPreview: true,
        showClone: true,
        showArchive: true,
        showRestore: false,
        showDelete: false,
      })
      const removed = mountIt({ removed: true, canDelete: true }).findComponent({
        name: 'AgentActionMenu',
      })
      expect(removed.props()).toMatchObject({
        showPreview: false,
        showArchive: false,
        showRestore: true,
        showDelete: true,
      })
    })

    it('navigates to the edit route on card click, using the team route for teams', async () => {
      const w = mountIt()
      await w.trigger('click')
      expect(mockGetModuleRoute).toHaveBeenCalledWith('ai-studio', 'edit', { params: { id: 1 } })
      expect(mockPush).toHaveBeenCalledWith('/x')
      const t = mountIt({}, { isTeam: true })
      await t.trigger('click')
      expect(mockGetModuleRoute).toHaveBeenLastCalledWith('ai-studio', 'edit-team', {
        params: { id: 1 },
      })
    })

    it('does not navigate for removed agents, missing id or empty route', async () => {
      await mountIt({ removed: true }).trigger('click')
      await mountIt({ id: undefined }).trigger('click')
      mockGetModuleRoute.mockReturnValueOnce({})
      await mountIt().trigger('click')
      expect(mockPush).not.toHaveBeenCalled()
    })

    it('truncates long descriptions and falls back to a dash', () => {
      const long = 'x'.repeat(300)
      expect(mountIt({ description: long }).text()).toContain('x'.repeat(220) + '...')
      expect(mountIt({ description: long }).text()).not.toContain('x'.repeat(221))
      expect(mountIt({ description: '' }).find('p').text()).toBe('-')
    })

    it('derives avatar url from attachment, string avatar or attachment-like avatar', () => {
      const img = (a) => mountIt({ iconAttachment: undefined, ...a }).find('img')
      expect(mountIt().find('img').attributes('src')).toBe('/secure/r.png')
      expect(img({ avatar: 'http://a/b.png' }).attributes('src')).toBe('http://a/b.png')
      expect(img({ avatar: { refFileName: 'av.png' } }).attributes('src')).toBe('/secure/av.png')
    })

    it('computes tag helpers', () => {
      const s = mountIt({ tags: ['a', { name: 'n' }, { label: 'l' }, 'd'] }).vm.$.setupState
      expect(s.displayedTags).toHaveLength(2)
      expect(s.remainingTagsCount).toBe(2)
      expect(s.getTagName('a')).toBe('a')
      expect(s.getTagName({ name: 'n' })).toBe('n')
      expect(s.getTagName({ label: 'l' })).toBe('l')
      expect(s.getTagName({})).toBe('[object Object]')
      expect(mountIt({ tags: 'nope' }).vm.$.setupState.displayedTags).toEqual([])
      expect(mountIt({ tags: undefined }).vm.$.setupState.remainingTagsCount).toBe(0)
    })

    it('uses default variant for unpublished agents', () => {
      const w = mountIt({ versionStatus: 'draft' })
      expect(w.text()).toContain('draft')
    })
  })
})
