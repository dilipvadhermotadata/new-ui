import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const api = vi.hoisted(() => ({ getWorkApi: vi.fn(), getConversationsApi: vi.fn() }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/components/conversation/api', () => ({
  getWorkApi: (...a) => api.getWorkApi(...a),
  getConversationsApi: (...a) => api.getConversationsApi(...a),
}))

import PanelActivity from '@/modules/ticket/components/detail/sidebar-v2/panel-activity.vue'

const file = (n) => ({ refFileName: `ref-${n}`, realName: `file-${n}.txt` })
const wrappers = []
// The attachments card is parked behind v-if="false", so its logic is only reachable via setup state.
const mountPanel = async (props = {}) => {
  const w = shallowMount(PanelActivity, {
    props: { resourceId: 100, moduleName: 'request', resource: {}, ...props },
  })
  wrappers.push(w)
  await flushPromises()
  return w
}
const st = (w) => w.vm.$.setupState

describe('PanelActivity attachments', () => {
  beforeEach(() => {
    api.getWorkApi.mockReset().mockResolvedValue({})
    api.getConversationsApi.mockReset().mockResolvedValue({ items: [] })
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  describe('merged list', () => {
    it('gathers resource, work and conversation attachments, de-duplicated by file ref', async () => {
      api.getWorkApi.mockResolvedValue({
        a: { fileAttachments: [file(4), file(1)] },
        b: {},
      })
      api.getConversationsApi.mockResolvedValue({
        items: [{ fileAttachments: [file(5)] }, {}],
      })
      const w = await mountPanel({
        resource: {
          fileAttachments: [file(1)],
          solutionFileAttachments: [file(2)],
          diagnosisFileAttachments: [file(3)],
        },
      })
      expect(api.getWorkApi).toHaveBeenCalledWith('request', 100)
      expect(api.getConversationsApi).toHaveBeenCalledWith('request', 100, {}, 1000, 0)
      expect(st(w).allAttachments.map((f) => f.refFileName)).toEqual([
        'ref-1',
        'ref-2',
        'ref-3',
        'ref-4',
        'ref-5',
      ])
      expect(st(w).allAttachments[0].sourceField).toBe('fileAttachments')
      expect(st(w).allAttachments[3].sourceField).toBeUndefined()
    })

    it('drops entries with no file key', async () => {
      const w = await mountPanel({ resource: { fileAttachments: [{}] } })
      expect(st(w).allAttachments).toEqual([])
    })

    it('leaves out the ticket own field when it is hidden by a form rule', async () => {
      const w = await mountPanel({
        attachmentsHidden: true,
        resource: { fileAttachments: [file(1)], solutionFileAttachments: [file(2)] },
      })
      expect(st(w).allAttachments.map((f) => f.refFileName)).toEqual(['ref-2'])
    })

    it('survives failing fetches and keeps resource-level files', async () => {
      api.getWorkApi.mockRejectedValue(new Error('x'))
      api.getConversationsApi.mockRejectedValue(new Error('y'))
      const w = await mountPanel({ resource: { fileAttachments: [file(1)] } })
      expect(st(w).allAttachments).toHaveLength(1)
    })

    it('tolerates null responses', async () => {
      api.getWorkApi.mockResolvedValue(null)
      api.getConversationsApi.mockResolvedValue({})
      const w = await mountPanel()
      expect(st(w).allAttachments).toEqual([])
    })

    it('shows four at first and all after the toggle', async () => {
      const resource = { fileAttachments: [1, 2, 3, 4, 5, 6].map(file) }
      const w = await mountPanel({ resource })
      expect(st(w).visibleAttachments).toHaveLength(4)
      st(w).showAll = true
      await w.vm.$nextTick()
      expect(st(w).visibleAttachments).toHaveLength(6)
    })
  })

  describe('add and remove permissions', () => {
    it.each([
      [{}, false],
      [{ disabled: true }, true],
      [{ attachmentsDisabled: true }, true],
      [{ attachmentsHidden: true }, true],
    ])('adding with %j is disabled=%s', async (props, expected) => {
      expect(st(await mountPanel(props)).isAttachmentsAddDisabled).toBe(expected)
    })

    it('only resource-level files can be removed', async () => {
      const w = await mountPanel()
      expect(st(w).canRemoveAttachment({ sourceField: 'fileAttachments' })).toBe(true)
      expect(st(w).canRemoveAttachment({})).toBe(false)
    })

    it('nothing can be removed while disabled', async () => {
      const w = await mountPanel({ disabled: true })
      expect(st(w).canRemoveAttachment({ sourceField: 'solutionFileAttachments' })).toBe(false)
    })

    it('a rule-disabled own field is locked but solution files are not', async () => {
      const w = await mountPanel({ attachmentsDisabled: true })
      expect(st(w).canRemoveAttachment({ sourceField: 'fileAttachments' })).toBe(false)
      expect(st(w).canRemoveAttachment({ sourceField: 'solutionFileAttachments' })).toBe(true)
    })
  })

  describe('writing back', () => {
    it('removing a file emits the shortened list for its source field', async () => {
      const w = await mountPanel({
        resource: { solutionFileAttachments: [file(1), file(2)] },
      })
      st(w).removeAttachment({ sourceField: 'solutionFileAttachments', refFileName: 'ref-1' })
      expect(w.emitted('update:modelValue')).toEqual([[{ solutionFileAttachments: [file(2)] }]])
    })

    it('removing from an empty field emits an empty list', async () => {
      const w = await mountPanel()
      st(w).removeAttachment({ sourceField: 'fileAttachments', refFileName: 'x' })
      expect(w.emitted('update:modelValue')).toEqual([[{ fileAttachments: [] }]])
    })

    it('a read-only file is ignored', async () => {
      const w = await mountPanel()
      st(w).removeAttachment({ refFileName: 'x' })
      expect(w.emitted('update:modelValue')).toBeUndefined()
    })

    it('the upload model reads the own files and emits new ones', async () => {
      const w = await mountPanel({ resource: { fileAttachments: [file(1)] } })
      expect(st(w).fileAttachmentsModel).toEqual([file(1)])
      st(w).fileAttachmentsModel = [file(1), file(2)]
      expect(w.emitted('update:modelValue')).toEqual([[{ fileAttachments: [file(1), file(2)] }]])
      expect(st(await mountPanel()).fileAttachmentsModel).toEqual([])
    })
  })

  it('worklog disabled follows only its own rule, not the general disabled flag', async () => {
    expect(st(await mountPanel({ disabled: true })).isWorklogDisabled).toBe(false)
    expect(st(await mountPanel({ worklogDisabled: true })).isWorklogDisabled).toBe(true)
  })
})
