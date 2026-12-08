import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AnnouncementActionNode from '../announcement-action-node.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'announcementAction' },
        nodeActionPropKey: 'announcement',
      },
    },
    actionNodeSupportedActions: {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('announcement-action-node.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { subject: 'X' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ subject: 'X' }])
  })

  it('emits output-change', () => {
    const w = shallowMountWithPlugins(AnnouncementActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('output-change', { x: 1 })
    expect(w.emitted('output-change').at(-1)).toEqual([{ x: 1 }])
  })

  describe('enable/disable announcement (state action)', () => {
    const buildToggleProvide = (propKey) => {
      const provide = buildProvide()
      provide.canvasContext.selectedNode.id = 'node-action-1'
      provide.canvasContext.selectedNode.attributes.nodeActionPropKey = propKey
      return provide
    }

    const mountToggle = (propKey, modelValue = { actions: [] }) =>
      shallowMountWithPlugins(AnnouncementActionNode, {
        props: { modelValue },
        global: { provide: buildToggleProvide(propKey) },
      })

    it.each(['enable_announcement', 'disable_announcement'])(
      'renders the toggle input, not the create form, for %s',
      (propKey) => {
        const w = mountToggle(propKey)
        expect(w.findComponent({ name: 'AnnouncementToggleInput' }).exists()).toBe(true)
        expect(w.findComponent({ name: 'AnnouncementActionInput' }).exists()).toBe(false)
      }
    )

    it('renders the create form for create_announcement', () => {
      const w = mountToggle('create_announcement')
      expect(w.findComponent({ name: 'AnnouncementActionInput' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'AnnouncementToggleInput' }).exists()).toBe(false)
    })

    it('seeds the action wrapper on mount so an untouched node still carries its actionType', () => {
      const w = mountToggle('disable_announcement')
      const emitted = w.emitted('update:modelValue').at(-1)[0]
      expect(emitted.actionType).toBe('AnnouncementStateAction')
      expect(emitted.actions).toEqual([
        { actionType: 'announcement_state', action: 'disable_announcement' },
      ])
    })

    it('wraps a picked objectId in the state-action shape', async () => {
      const w = mountToggle('enable_announcement')
      w.findComponent({ name: 'AnnouncementToggleInput' }).vm.$emit('update:modelValue', {
        objectId: 42,
      })
      await w.vm.$nextTick()
      expect(w.emitted('update:modelValue').at(-1)[0]).toEqual({
        actions: [
          { objectId: 42, actionType: 'announcement_state', action: 'enable_announcement' },
        ],
        actionType: 'AnnouncementStateAction',
      })
    })

    it('keeps create_announcement on the AnnouncementAction shape', async () => {
      const w = mountToggle('create_announcement')
      w.findComponent({ name: 'AnnouncementActionInput' }).vm.$emit('update:modelValue', {
        name: 'Outage',
      })
      await w.vm.$nextTick()
      const emitted = w.emitted('update:modelValue').at(-1)[0]
      expect(emitted.actionType).toBe('AnnouncementAction')
      expect(emitted.actions[0].actionType).toBe('announcement')
    })

    it('publishes announcement output for the state actions too', () => {
      const w = mountToggle('disable_announcement')
      expect(w.emitted('output-change').at(-1)[0]).toEqual({
        model: 'announcement',
        type: 'record',
        entityId: 'node-action-1',
      })
    })

    it('reads objectId back out of a saved action', () => {
      const w = mountToggle('enable_announcement', {
        actions: [{ objectId: 9, actionType: 'announcement_state', action: 'enable_announcement' }],
      })
      expect(w.findComponent({ name: 'AnnouncementToggleInput' }).props('modelValue')).toEqual({
        objectId: 9,
        actionType: 'announcement_state',
        action: 'enable_announcement',
      })
    })
  })
})
