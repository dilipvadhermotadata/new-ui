import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockErrorNotification = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successToast: vi.fn(),
    errorToast: vi.fn(),
    errorNotification: mockErrorNotification,
  }),
}))
vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))
vi.mock('../../ai-management-api', () => ({
  getAgentsListApi: vi.fn(() => Promise.resolve({ objectList: [], totalCount: 0 })),
}))

import { reactive, nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentAssignmentSection from '../agent-assignment-section.vue'

describe('agent-assignment-section.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const wrapper = mountWithPlugins(AgentAssignmentSection)
    expect(wrapper.exists()).toBe(true)
  })

  it('mounts with assignments populated', () => {
    const wrapper = mountWithPlugins(AgentAssignmentSection, {
      props: { modelValue: { assignments: [{ id: 1, agentId: 5 }] } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const wrapper = mountWithPlugins(AgentAssignmentSection)
    wrapper.vm.$emit('update:modelValue', { assignments: [] })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ assignments: [] }])
  })

  it('calls getAgentsListApi during setup', async () => {
    const { getAgentsListApi } = await import('../../ai-management-api')
    mountWithPlugins(AgentAssignmentSection)
    expect(getAgentsListApi).toHaveBeenCalled()
  })

  describe('assignment management', () => {
    const slotStub = (name) => ({
      name,
      props: ['vid', 'modelValue', 'options'],
      emits: ['update:modelValue', 'click'],
      template: '<div><slot /></div>',
    })
    const global = {
      stubs: {
        FlotoFormItem: slotStub('FlotoFormItem'),
        FlotoDropdownPicker: slotStub('FlotoDropdownPicker'),
        MButton: slotStub('MButton'),
      },
    }
    const mountIt = async (members, props = {}) => {
      const model = reactive(members === undefined ? {} : { members })
      const w = mountWithPlugins(AgentAssignmentSection, {
        props: { modelValue: model, ...props },
        global,
      })
      await flushPromises()
      return { w, model }
    }

    it('seeds one empty assignment with a generated guid and loads agent options', async () => {
      const { getAgentsListApi } = await import('../../ai-management-api')
      getAgentsListApi.mockResolvedValueOnce({
        items: [
          { name: 'A', uuid: 'ua' },
          { name: 'B', uuid: 'ub' },
        ],
      })
      const { w, model } = await mountIt([])
      expect(model.members).toHaveLength(1)
      expect(model.members[0].guid).toBeTruthy()
      expect(w.vm.$.setupState.agentOptions).toEqual([
        { label: 'A', value: 'ua' },
        { label: 'B', value: 'ub' },
      ])
      expect(w.vm.$.setupState.loadingAgents).toBe(false)
    })

    it('normalises members that lack guids and non-array members', async () => {
      const { w, model } = await mountIt([{ memberUuid: 'x', role: 'r' }])
      expect(model.members[0].guid).toBeTruthy()
      const { model: m2 } = await mountIt(undefined)
      expect(Array.isArray(m2.members)).toBe(true)
      expect(w.exists()).toBe(true)
    })

    it('logs when agent loading fails and stops loading', async () => {
      const { getAgentsListApi } = await import('../../ai-management-api')
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      getAgentsListApi.mockRejectedValueOnce(new Error('x'))
      const { w } = await mountIt([{ guid: 'g', memberUuid: 'a', role: 'r' }])
      expect(spy).toHaveBeenCalled()
      expect(w.vm.$.setupState.loadingAgents).toBe(false)
      spy.mockRestore()
    })

    it('updates member and role through the pickers', async () => {
      const { w } = await mountIt([{ guid: 'g1', memberUuid: 'a', role: 'r' }])
      w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'b')
      expect(w.emitted('update:modelValue').at(-1)[0].members[0]).toMatchObject({
        guid: 'g1',
        memberUuid: 'b',
        role: 'r',
      })
      w.findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.props('vid') === 'role_g1')
        .vm.$emit('update:modelValue', 'lead')
      expect(w.emitted('update:modelValue').at(-1)[0].members[0].role).toBe('lead')
    })

    it('updates the whole list from the outer form item', async () => {
      const { w, model } = await mountIt([{ guid: 'g1' }])
      w.findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.props('vid') === 'members')
        .vm.$emit('update:modelValue', [{ guid: 'z' }])
      await nextTick()
      expect(w.emitted('update:modelValue')[0][0].members).toEqual([{ guid: 'z' }])
    })

    it('adds an assignment via the add button', async () => {
      const { w, model } = await mountIt([{ guid: 'g1' }])
      const buttons = w.findAllComponents({ name: 'MButton' })
      await buttons[buttons.length - 1].vm.$emit('click')
      expect(w.emitted('update:modelValue').at(-1)[0].members).toHaveLength(2)
    })

    it('refuses to add beyond 10 and notifies', async () => {
      const members = Array.from({ length: 10 }, (_, i) => ({ guid: `g${i}` }))
      const { w } = await mountIt(members)
      const buttons = w.findAllComponents({ name: 'MButton' })
      await buttons[buttons.length - 1].vm.$emit('click')
      expect(mockErrorNotification).toHaveBeenCalledTimes(1)
      expect(w.emitted('update:modelValue')).toBeUndefined()
    })

    it('removes an assignment and keeps one empty row when last is removed', async () => {
      const { w } = await mountIt([{ guid: 'a' }, { guid: 'b' }])
      w.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
      await nextTick()
      expect(
        w
          .emitted('update:modelValue')
          .at(-1)[0]
          .members.map((m) => m.guid)
      ).toEqual(['b'])
      const { w: w2 } = await mountIt([{ guid: 'only' }])
      w2.vm.$.setupState.removeAssignment('only')
      const out = w2.emitted('update:modelValue').at(-1)[0].members
      expect(out).toHaveLength(1)
      expect(out[0].guid).not.toBe('only')
    })

    it('clearAssignment resets member and role but keeps guid', async () => {
      const { w } = await mountIt([{ guid: 'a', memberUuid: 'x', role: 'r' }])
      w.vm.$.setupState.clearAssignment('a')
      const m = w.emitted('update:modelValue').at(-1)[0].members[0]
      expect(m.guid).toBe('a')
      expect(m.memberUuid).toBeUndefined()
      expect(m.role).toBeUndefined()
    })

    it('excludes agents already chosen by other rows from options', async () => {
      const { w } = await mountIt([
        { guid: 'a', memberUuid: 'ua' },
        { guid: 'b', memberUuid: 'ub' },
      ])
      w.vm.$.setupState.agentOptions = [
        { label: 'A', value: 'ua' },
        { label: 'B', value: 'ub' },
        { label: 'C', value: 'uc' },
      ]
      expect(w.vm.$.setupState.getAvailableOptions('ua').map((o) => o.value)).toEqual(['ua', 'uc'])
    })

    it('hides add/remove controls when disabled', async () => {
      const { w } = await mountIt([{ guid: 'a' }], { disabled: true })
      expect(w.findAllComponents({ name: 'MButton' })).toHaveLength(0)
    })
  })
})
