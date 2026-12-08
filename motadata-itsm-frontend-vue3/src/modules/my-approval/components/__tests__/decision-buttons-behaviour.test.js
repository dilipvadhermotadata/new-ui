import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const ctl = vi.hoisted(() => ({ portal: null }))
const mocks = vi.hoisted(() => ({
  updateApproverApi: vi.fn(),
  openForm: vi.fn(),
  closeForm: vi.fn(),
  submit: vi.fn(),
  hide: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@components/approval/approval-api', () => ({
  updateApproverApi: (...a) => mocks.updateApproverApi(...a),
}))
vi.mock('@state/auth/helpers', async () => {
  const { ref } = await import('vue')
  ctl.portal = ref(false)
  return { useAuthComputed: () => ({ isPortalLogin: ctl.portal }) }
})
vi.mock('@components/note-rules/note-rules.vue', async () => {
  const { defineComponent, h } = await import('vue')
  return {
    __esModule: true,
    default: defineComponent({
      name: 'NoteRules',
      props: ['createFn', 'noteIsOptional'],
      setup(_, { slots, expose }) {
        expose({ openForm: () => mocks.openForm(), closeForm: () => mocks.closeForm() })
        return () =>
          h('div', [
            h('header', slots.header?.()),
            h(
              'footer',
              slots.actions?.({ hide: mocks.hide, submit: mocks.submit, processing: false })
            ),
          ])
      },
    }),
  }
})

import ApproveBtn from '../approve-btn.vue'
import RejectBtn from '../reject-btn.vue'
import ReferBackBtn from '../refer-back-btn.vue'

const item = { id: 1, approverId: 5, name: 'APR', status: 'pending' }
const trigger =
  '<template #trigger="{ onUpdate }"><button class="go" @click="onUpdate" /></template>'

describe.each([
  [
    'ApproveBtn',
    ApproveBtn,
    'approved',
    'approve',
    { allowAddNoteOnApprovingRejectingApproval: true },
  ],
  ['RejectBtn', RejectBtn, 'rejected', 'reject', { noteRequiredToReject: true }],
  ['ReferBackBtn', ReferBackBtn, 'referred_back', 'refer_back', {}],
])('%s', (_, Component, status, actionLabel, noteSettings) => {
  const wrappers = []
  const mountBtn = (approvalSettings = {}, slots = { trigger }) => {
    const w = mount(Component, { props: { item, approvalSettings }, slots })
    wrappers.push(w)
    return w
  }
  const note = (w) => w.findComponent({ name: 'NoteRules' })
  const noteNeeded = status === 'referred_back' || Object.keys(noteSettings).length > 0

  beforeEach(() => {
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.updateApproverApi.mockResolvedValue({})
    ctl.portal.value = false
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('the trigger sends the item as the approver with the new status, then asks for a refresh', async () => {
    const w = mountBtn(status === 'referred_back' ? {} : {})
    if (status === 'referred_back') {
      await w.find('.go').trigger('click')
      expect(mocks.openForm).toHaveBeenCalled()
      return
    }
    await w.find('.go').trigger('click')
    await flushPromises()
    expect(mocks.updateApproverApi).toHaveBeenCalledWith({ ...item, id: 5, status }, false)
    expect(w.emitted('refresh')).toHaveLength(1)
    expect(mocks.openForm).not.toHaveBeenCalled()
  })

  it('tells the API when the user is on the portal', async () => {
    ctl.portal.value = true
    const w = mountBtn()
    await w.vm.update({ id: 5, status: 'ignored' })
    expect(mocks.updateApproverApi).toHaveBeenCalledWith({ id: 5, status: 'ignored' }, true)
  })

  it('other statuses skip the note drawer even when notes are configured', async () => {
    const w = mountBtn(noteSettings)
    await w.vm.update({ id: 5, status: 'ignored' })
    expect(mocks.openForm).not.toHaveBeenCalled()
    expect(mocks.updateApproverApi).toHaveBeenCalled()
  })

  it('a forced update never opens the drawer', async () => {
    const w = mountBtn(noteSettings)
    await w.vm.update({ id: 5, status }, true)
    expect(mocks.openForm).not.toHaveBeenCalled()
    expect(mocks.updateApproverApi).toHaveBeenCalled()
  })

  describe('with a note step', () => {
    it('opens the note drawer and waits', async () => {
      const w = mountBtn(noteSettings)
      await w.find('.go').trigger('click')
      expect(mocks.openForm).toHaveBeenCalled()
      expect(mocks.updateApproverApi).not.toHaveBeenCalled()
      expect(w.emitted('refresh')).toBeUndefined()
    })

    it('saves the note together with the pending decision, closes and refreshes', async () => {
      const w = mountBtn(noteSettings)
      await w.find('.go').trigger('click')
      await note(w).props('createFn')({ note: 'because' })
      await flushPromises()
      expect(mocks.updateApproverApi).toHaveBeenCalledWith(
        { ...item, id: 5, status, note: 'because' },
        false
      )
      expect(mocks.closeForm).toHaveBeenCalled()
      expect(w.emitted('refresh').length).toBeGreaterThan(0)
    })
  })

  it('titles the drawer with the header slot or the status', () => {
    expect(mountBtn(noteSettings, { trigger }).find('header').text()).toBe(
      status === 'referred_back' ? 'refer_back' : status
    )
    expect(mountBtn(noteSettings, { trigger, header: '<b>APR-1</b>' }).find('header').text()).toBe(
      'APR-1'
    )
  })

  it('the drawer footer submits or hides', async () => {
    const w = mountBtn(noteSettings)
    const [submit, cancel] = w.findAll('footer .stub-MButton')
    expect(submit.text()).toBe(actionLabel)
    expect(cancel.text()).toBe('cancel')
    await submit.trigger('click')
    await cancel.trigger('click')
    expect(mocks.submit).toHaveBeenCalled()
    expect(mocks.hide).toHaveBeenCalled()
  })

  it('hide clears the form state without error', () => {
    const w = mountBtn()
    w.vm.hide()
    expect(w.vm.formData).toEqual({})
  })

  it('note optionality follows the approval settings', () => {
    expect(noteNeeded).toBeDefined()
    const optional = (settings) => note(mountBtn(settings)).props('noteIsOptional')
    if (status === 'approved') {
      expect(optional({})).toBeDefined()
    } else if (status === 'rejected') {
      expect(optional({ allowAddNoteOnApprovingRejectingApproval: true })).toBe(true)
      expect(
        optional({ allowAddNoteOnApprovingRejectingApproval: true, noteRequiredToReject: true })
      ).toBe(false)
      expect(optional({})).toBeFalsy()
    }
  })
})

describe('RejectBtn note rules', () => {
  const wrappers = []
  const mountBtn = (approvalSettings) => {
    const w = mount(RejectBtn, { props: { item, approvalSettings }, slots: { trigger } })
    wrappers.push(w)
    return w
  }
  beforeEach(() => {
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.updateApproverApi.mockResolvedValue({})
  })
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it.each([
    ['required', { noteRequiredToReject: true }, true],
    ['optional', { allowAddNoteOnApprovingRejectingApproval: true }, true],
    ['neither', {}, false],
  ])('a note is %s -> drawer opens: %s', async (_, settings, opens) => {
    const w = mountBtn(settings)
    await w.find('.go').trigger('click')
    await flushPromises()
    expect(mocks.openForm.mock.calls.length > 0).toBe(opens)
    expect(mocks.updateApproverApi.mock.calls.length > 0).toBe(!opens)
  })
})

describe('ApproveBtn note rules', () => {
  it('only the allow-note setting opens the drawer, never noteRequiredToReject', async () => {
    Object.values(mocks).forEach((f) => f.mockReset())
    mocks.updateApproverApi.mockResolvedValue({})
    const w = mount(ApproveBtn, {
      props: { item, approvalSettings: { noteRequiredToReject: true } },
      slots: { trigger },
    })
    await w.find('.go').trigger('click')
    await flushPromises()
    expect(mocks.openForm).not.toHaveBeenCalled()
    expect(mocks.updateApproverApi).toHaveBeenCalled()
    w.unmount()
  })
})
