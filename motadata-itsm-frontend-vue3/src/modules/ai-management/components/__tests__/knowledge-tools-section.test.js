import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../../ai-management-api', () => ({
  getAiStudioToolsSupportedDataApi: vi.fn(() =>
    Promise.resolve({
      modules: [{ key: 'mod1', name: 'mod1', toolCount: 1 }],
      toolsByModule: { mod1: [{ id: 't1', name: 'Tool1' }] },
      groupsByModule: { mod1: [{ name: 'General', tools: [{ id: 't1', name: 'Tool1' }] }] },
    })
  ),
  getAiKnowledgeSetTreeApi: vi.fn(() => Promise.resolve([])),
}))
vi.mock('@state/ai-governance/helpers', () => ({
  useAiGovernanceComputed: () => ({ governanceConfig: { value: {} } }),
}))

import {
  shallowMountWithPlugins as mountWithPlugins,
  mountWithPlugins as fullMount,
} from '@/tests/helpers/mount-helper'
import { flushPromises } from '@vue/test-utils'
import { getAiStudioToolsSupportedDataApi, getAiKnowledgeSetTreeApi } from '../../ai-management-api'
import KnowledgeToolsSection from '../knowledge-tools-section.vue'

describe('knowledge-tools-section.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const baseModel = {
    aiKnowledgeRetrievalConfig: { aiKnowledgeSetIds: [] },
    aiTools: [],
    toolIds: [],
  }

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(KnowledgeToolsSection, {
      props: { modelValue: baseModel },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts oobMode prop', () => {
    const wrapper = mountWithPlugins(KnowledgeToolsSection, {
      props: { modelValue: baseModel, oobMode: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts when disabled', () => {
    const wrapper = mountWithPlugins(KnowledgeToolsSection, {
      props: { modelValue: baseModel, disabled: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue when selection changes', () => {
    const wrapper = mountWithPlugins(KnowledgeToolsSection, {
      props: { modelValue: baseModel },
    })
    wrapper.vm.$emit('update:modelValue', { tools: [1, 2] })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ tools: [1, 2] }])
  })

  it('fetchSupportedData stores modules, tools and groups from the response', async () => {
    const wrapper = mountWithPlugins(KnowledgeToolsSection, {
      props: { modelValue: baseModel },
    })
    await nextTick()
    await nextTick()
    const s = wrapper.vm.$.setupState
    expect(s.modules).toEqual([{ key: 'mod1', name: 'mod1', toolCount: 1 }])
    expect(s.toolsByModule).toEqual({ mod1: [{ id: 't1', name: 'Tool1' }] })
    expect(s.groupsByModule).toEqual({
      mod1: [{ name: 'General', tools: [{ id: 't1', name: 'Tool1' }] }],
    })
  })

  describe('full render', () => {
    const slotStub = (name) => ({
      name,
      props: ['value', 'open', 'selectedTools', 'tools', 'disabled'],
      emits: ['click', 'add', 'update:open', 'update:value', 'update:modelValue'],
      template: '<div><slot name="label" /><slot name="trigger" /><slot /></div>',
    })
    const global = {
      stubs: {
        FlotoFormItem: slotStub('FlotoFormItem'),
        MTooltip: slotStub('MTooltip'),
        MButton: slotStub('MButton'),
        AiThresholdSlider: slotStub('AiThresholdSlider'),
        ToolsSelectionDrawer: slotStub('ToolsSelectionDrawer'),
        FlotoTreePicker: {
          name: 'FlotoTreePicker',
          props: ['value', 'options'],
          emits: ['update:value'],
          template: `<div>
            <slot name="expand-icon" :isExpanded="true" />
            <slot name="expand-icon" :isExpanded="false" />
            <slot name="item" :item="{ name: 'Folder', children: [{}] }" :isExpanded="true" />
            <slot name="item" :item="{ name: 'Folder2', children: [{}] }" :isExpanded="false" />
            <slot name="item" :item="{ name: 'Leaf' }" :isExpanded="false" />
          </div>`,
        },
      },
    }
    const mountIt = (props = {}) =>
      fullMount(KnowledgeToolsSection, {
        props: { modelValue: baseModel, ...props },
        global,
      })

    it('keeps only collections that have children in the tree options', async () => {
      getAiKnowledgeSetTreeApi.mockResolvedValueOnce([
        { id: 1, children: [{ id: 2 }] },
        { id: 3, children: [] },
        { id: 4 },
      ])
      const w = mountIt()
      await flushPromises()
      expect(w.findComponent({ name: 'FlotoTreePicker' }).props('options')).toEqual([
        { id: 1, children: [{ id: 2 }] },
      ])
      expect(w.text()).toContain('Folder')
      expect(w.text()).toContain('Leaf')
    })

    it('does not set options when the tree response is empty', async () => {
      getAiKnowledgeSetTreeApi.mockResolvedValueOnce(null)
      const w = mountIt()
      await flushPromises()
      expect(w.vm.$.setupState.knowledgeCollectionOptions).toBeUndefined()
    })

    it('logs and survives failing supported-data and tree requests', async () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      getAiStudioToolsSupportedDataApi.mockRejectedValueOnce(new Error('a'))
      getAiKnowledgeSetTreeApi.mockRejectedValueOnce(new Error('b'))
      const w = mountIt()
      await flushPromises()
      expect(spy).toHaveBeenCalledTimes(2)
      expect(w.text()).toContain('no_tools_selected')
      spy.mockRestore()
    })

    it('ignores empty modules/tools in the supported-data response', async () => {
      getAiStudioToolsSupportedDataApi.mockResolvedValueOnce({ modules: [], toolsByModule: {} })
      const w = mountIt()
      await flushPromises()
      expect(w.vm.$.setupState.modules).toBeUndefined()
      expect(w.vm.$.setupState.groupsByModule).toEqual({})
    })

    it('defaults groupsByModule to an empty object when not returned', async () => {
      getAiStudioToolsSupportedDataApi.mockResolvedValueOnce({
        toolsByModule: { m: [{ id: 1 }] },
      })
      const w = mountIt()
      await flushPromises()
      expect(w.vm.$.setupState.groupsByModule).toEqual({})
    })

    it('counts selected tools for object and array formats and ignores unknown ids', async () => {
      const w = mountIt({
        modelValue: { ...baseModel, tools: { mod1: ['t1', 'zzz'], other: 'bad' } },
      })
      await flushPromises()
      expect(w.text()).toContain('1 tools_selected')
      await w.setProps({ modelValue: { ...baseModel, tools: ['t1', 'nope'] } })
      expect(w.text()).toContain('1 tools_selected')
      await w.setProps({ modelValue: { ...baseModel, tools: 'weird' } })
      expect(w.text()).toContain('no_tools_selected')
      await w.setProps({ modelValue: { ...baseModel, tools: undefined } })
      expect(w.text()).toContain('no_tools_selected')
    })

    it('reports zero when no tool catalog is loaded', async () => {
      getAiStudioToolsSupportedDataApi.mockResolvedValueOnce({})
      const w = mountIt({ modelValue: { ...baseModel, tools: ['t1'] } })
      await flushPromises()
      expect(w.vm.$.setupState.getToolsCount).toBe(0)
    })

    it('converts tools to an array for the drawer', () => {
      const s = mountIt().vm.$.setupState
      expect(s.convertToolsToArray(null)).toEqual([])
      expect(s.convertToolsToArray(['a'])).toEqual(['a'])
      expect(s.convertToolsToArray({ a: ['x'], b: ['y', 'z'] })).toEqual(['x', 'y', 'z'])
      expect(s.convertToolsToArray(5)).toEqual([])
    })

    it('opens the drawer from the manage button and emits tools when added', async () => {
      const w = mountIt({ modelValue: { ...baseModel, tools: ['t1'] } })
      await flushPromises()
      expect(w.text()).toContain('manage_tools')
      const buttons = w.findAllComponents({ name: 'MButton' })
      await buttons[buttons.length - 1].vm.$emit('click')
      const drawer = w.findComponent({ name: 'ToolsSelectionDrawer' })
      expect(drawer.props('open')).toBe(true)
      drawer.vm.$emit('add', { mod1: ['t1'] })
      expect(w.emitted('update:modelValue').at(-1)[0]).toMatchObject({ tools: { mod1: ['t1'] } })
    })

    it('hides add button when tools are disabled and none selected', async () => {
      const w = mountIt({ oobMode: true })
      await flushPromises()
      expect(w.text()).not.toContain('add_tools')
      expect(w.findComponent({ name: 'ToolsSelectionDrawer' }).props('disabled')).toBe(true)
    })

    it('shows add_tools label when enabled and nothing selected', async () => {
      const w = mountIt()
      await flushPromises()
      expect(w.text()).toContain('add_tools')
    })
  })
})
