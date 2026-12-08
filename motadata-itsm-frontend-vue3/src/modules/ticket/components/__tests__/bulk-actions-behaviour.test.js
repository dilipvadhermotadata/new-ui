import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'
import { slotStub } from '@tests/helpers/slot-stub'

const { ctl, spies, mk } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  const { vi } = await import('vitest')
  const spies = {
    update: vi.fn(),
    del: vi.fn(),
    unspam: vi.fn(),
    unarchive: vi.fn(),
    permDelete: vi.fn(),
    hide: vi.fn(),
    open: {},
    trigger: vi.fn(),
  }
  const ctl = { findStatus: {} }
  const mk = (name, extraProps = []) => {
    spies.open[name] = vi.fn()
    return defineComponent({
      name,
      props: [
        'moduleName',
        'selectedIds',
        'selectedItemIds',
        'defautlPrimary',
        'handleClaimRequests',
        'handleCloseRequests',
        'handleResolveRequests',
        'handleAssignRequests',
        'handleSpamRequests',
        'handleRestoreItems',
        'handleDeleteItems',
        'handleUnSpamRequests',
        'handleArchiveRequests',
        ...extraProps,
      ],
      emits: ['trigger', 'done', 'bulk-update-error'],
      setup(_, { expose }) {
        expose({ open: spies.open[name], triggerAction: spies.open[name] })
        return () => h('div', { class: `child-${name}` })
      },
    })
  }
  return { ctl, spies, mk }
})

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@/state/auth/authStore', () => ({ useAuthStore: () => ({ user: { id: 11 } }) }))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestFindStatus: ref((key) => ctl.findStatus[key]),
    problemFindStatus: ref(null),
  }),
}))
vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: defineComponent({
    name: 'BulkActionMenu',
    props: ['actions'],
    setup(_, { slots }) {
      return () =>
        h(
          'div',
          Object.entries(slots).map(([name, fn]) =>
            h('div', { 'data-slot': name }, fn({ hide: spies.hide }))
          )
        )
    },
  }),
}))
vi.mock('../action-menu-items/update.vue', () => ({ default: mk('Update') }))
vi.mock('../action-menu-items/add-solution.vue', () => ({ default: mk('AddSolution') }))
vi.mock('../action-menu-items/add-diagnosis.vue', () => ({ default: mk('AddDiagnosis') }))
vi.mock('../action-menu-items/mark-as-spam.vue', () => ({ default: mk('MarkAsSpam') }))
vi.mock('../action-menu-items/unmark-as-spam.vue', () => ({ default: mk('UnmarkAsSpam') }))
vi.mock('../action-menu-items/archive.vue', () => ({ default: mk('Archive') }))
vi.mock('../action-menu-items/restore.vue', () => ({ default: mk('Restore') }))
vi.mock('../action-menu-items/delete.vue', () => ({ default: mk('Delete') }))
vi.mock('../action-menu-items/claim.vue', () => ({ default: mk('Claim') }))
vi.mock('../action-menu-items/assign.vue', () => ({ default: mk('Assign') }))
vi.mock('../action-menu-items/close.vue', () => ({ default: mk('Close') }))
vi.mock('../action-menu-items/resolve.vue', () => ({ default: mk('Resolve') }))
vi.mock('../action-menu-items/merge/merge.vue', () => ({ default: mk('Merge') }))
vi.mock('../../ticket-api', () => ({
  bulkUpdateApi: (...a) => spies.update(...a),
  bulkDeleteApi: (...a) => spies.del(...a),
  bulkUnMarkAsSpamApi: (...a) => spies.unspam(...a),
  bulkUnarchiveApi: (...a) => spies.unarchive(...a),
  bulkPermanentDeleteApi: (...a) => spies.permDelete(...a),
}))

import BulkActions from '../bulk-actions.vue'

const wrappers = []
const refreshList = vi.fn()
const toggleSelectAll = vi.fn()
const mountIt = (props = {}) => {
  const w = mount(BulkActions, {
    props: {
      moduleName: 'request',
      selectedItemIds: [1, 2],
      selectedItemFullDetails: [
        { id: 1, subject: 'S1', name: 'REQ-1' },
        { id: 2, subject: 'S2', name: 'REQ-2' },
      ],
      items: [],
      toggleSelectAll,
      refreshList,
      ...props,
    },
    global: {
      stubs: {
        FlotoAnchorLink: { template: '<a v-bind="$attrs"><slot /></a>' },
        FlotoTechnicianPicker: slotStub('FlotoTechnicianPicker', {
          slotProps: { trigger: { toggle: () => spies.trigger() } },
        }),
      },
    },
  })
  wrappers.push(w)
  return w
}
const child = (w, name) => w.findComponent({ name })

describe('BulkActions behaviour', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    ctl.findStatus = { closed: { id: 4 }, resolved: { id: 5 } }
    refreshList.mockClear()
    toggleSelectAll.mockClear()
    spies.update.mockReset().mockResolvedValue({ failed: [] })
    spies.del.mockReset().mockResolvedValue({ failed: [] })
    spies.unspam.mockReset().mockResolvedValue()
    spies.unarchive.mockReset().mockResolvedValue({ failed: [] })
    spies.permDelete.mockReset().mockResolvedValue({ failed: [] })
    spies.hide.mockClear()
    spies.trigger.mockClear()
    Object.values(spies.open).forEach((s) => s.mockClear())
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  describe('menu items open their drawers after the dropdown closes', () => {
    it.each([
      ['update', 'Update'],
      ['add_solution', 'AddSolution'],
      ['diagnosis', 'AddDiagnosis'],
      ['merge', 'Merge'],
      ['claim', 'Claim'],
      ['close', 'Close'],
      ['resolve', 'Resolve'],
    ])('%s link', async (label, component) => {
      const w = mountIt()
      await w.find(`a[aria-label="${label}"]`).trigger('click')
      expect(spies.hide).toHaveBeenCalledTimes(1)
      expect(spies.open[component]).not.toHaveBeenCalled()
      vi.advanceTimersByTime(400)
      expect(spies.open[component]).toHaveBeenCalledTimes(1)
    })

    it('assign opens the technician picker and hands the choice to the assign drawer', async () => {
      const w = mountIt()
      await w.find('a[aria-label="assign"]').trigger('click')
      expect(spies.trigger).toHaveBeenCalled()
      w.findComponent({ name: 'FlotoTechnicianPicker' }).vm.$emit('selected', { id: 3 })
      expect(spies.open.Assign).toHaveBeenCalledWith({ id: 3 })
    })
  })

  describe('request updates', () => {
    it('claim assigns the current user, with the note data', async () => {
      const w = mountIt()
      await child(w, 'Claim').props('handleClaimRequests')({ notes: 'n' })
      expect(spies.update).toHaveBeenCalledWith('request', [1, 2], { technicianId: 11, notes: 'n' })
      expect(refreshList).toHaveBeenCalled()
    })

    it('claim works without a note', async () => {
      const w = mountIt()
      await child(w, 'Claim').props('handleClaimRequests')()
      expect(spies.update.mock.calls[0][2]).toEqual({ technicianId: 11 })
    })

    it('assign uses the chosen technician', async () => {
      const w = mountIt()
      await child(w, 'Assign').props('handleAssignRequests')(77, { notes: 'x' })
      expect(spies.update).toHaveBeenCalledWith('request', [1, 2], { technicianId: 77, notes: 'x' })
      await child(w, 'Assign').props('handleAssignRequests')(78)
      expect(spies.update.mock.calls[1][2]).toEqual({ technicianId: 78 })
    })

    it.each([
      ['Close', 'handleCloseRequests', 4],
      ['Resolve', 'handleResolveRequests', 5],
    ])('%s sets the matching status with its note', async (name, prop, id) => {
      const w = mountIt()
      await child(w, name).props(prop)({ notes: 'n' })
      expect(spies.update).toHaveBeenCalledWith('request', [1, 2], { statusId: id, notes: 'n' })
      await child(w, name).props(prop)()
      expect(spies.update.mock.calls[1][2]).toEqual({ statusId: id })
    })

    it.each([
      ['Close', 'handleCloseRequests'],
      ['Resolve', 'handleResolveRequests'],
    ])('%s is a no-op when the status does not exist', async (name, prop) => {
      ctl.findStatus = {}
      const w = mountIt()
      await expect(child(w, name).props(prop)()).resolves.toBeUndefined()
      expect(spies.update).not.toHaveBeenCalled()
    })

    it.each([
      ['Close', 'handleCloseRequests'],
      ['Resolve', 'handleResolveRequests'],
    ])('%s is a no-op for a module without a status finder', async (name, prop) => {
      const w = mountIt({ moduleName: 'problem' })
      await child(w, name).props(prop)()
      expect(spies.update).not.toHaveBeenCalled()
    })

    it('mark as spam flags the selection and refreshes', async () => {
      const w = mountIt()
      await child(w, 'MarkAsSpam').props('handleSpamRequests')()
      expect(spies.update).toHaveBeenCalledWith('request', [1, 2], { spam: true })
      expect(refreshList).toHaveBeenCalled()
    })
  })

  describe('spam, archive and restore', () => {
    it('un-spam clears the flag for the selection', async () => {
      const w = mountIt({ mode: 'spam' })
      await child(w, 'UnmarkAsSpam').props('handleUnSpamRequests')()
      expect(spies.unspam).toHaveBeenCalledWith([1, 2])
      expect(refreshList).toHaveBeenCalled()
    })

    it('archive deletes with the bulk delete api and reports failures with subjects', async () => {
      spies.del.mockResolvedValue({ failed: [{ id: 2, reason: 'r' }] })
      const w = mountIt()
      await child(w, 'Archive').props('handleArchiveRequests')()
      expect(spies.del).toHaveBeenCalledWith('request', [1, 2])
      expect(w.emitted('bulk-update-error')[0][0]).toEqual([
        { id: 2, reason: 'r', subject: 'S2', name: 'REQ-2' },
      ])
    })

    it('restore un-archives and clears the error banner on success', async () => {
      const w = mountIt({ mode: 'archive' })
      await child(w, 'Restore').props('handleRestoreItems')()
      expect(spies.unarchive).toHaveBeenCalledWith('request', [1, 2])
      expect(w.emitted('bulk-update-error')[0]).toEqual([[]])
      expect(refreshList).toHaveBeenCalled()
    })

    it('permanent delete reports a response with no failed list as empty', async () => {
      spies.permDelete.mockResolvedValue({})
      const w = mountIt({ mode: 'archive' })
      await child(w, 'Delete').props('handleDeleteItems')()
      expect(w.emitted('bulk-update-error')[0]).toEqual([[]])
    })

    it('failures keep their own subject or name, and unknown ids pass through', async () => {
      spies.update.mockResolvedValue({
        failed: [{ id: 1, subject: 'own' }, { id: 2, name: 'N' }, { id: 99 }],
      })
      const w = mountIt()
      await child(w, 'Claim').props('handleClaimRequests')()
      expect(w.emitted('bulk-update-error')[0][0]).toEqual([
        { id: 1, subject: 'own' },
        { id: 2, name: 'N' },
        { id: 99 },
      ])
    })
  })

  describe('drawer events', () => {
    it.each([
      'Update',
      'Merge',
      'AddSolution',
      'AddDiagnosis',
      'Claim',
      'Close',
      'Resolve',
      'Assign',
    ])('%s done refreshes the list', (name) => {
      const w = mountIt()
      child(w, name).vm.$emit('done')
      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it.each(['Update', 'Merge', 'AddSolution', 'AddDiagnosis'])(
      '%s failures are surfaced',
      (name) => {
        const w = mountIt()
        child(w, name).vm.$emit('bulk-update-error', [{ id: 1 }])
        expect(w.emitted('bulk-update-error')[0][0]).toEqual([
          { id: 1, subject: 'S1', name: 'REQ-1' },
        ])
      }
    )

    it('merge receives the default primary', () => {
      const w = mountIt({ defautlPrimary: { id: 5 } })
      expect(child(w, 'Merge').props('defautlPrimary')).toEqual({ id: 5 })
    })

    it('unselect all clears the selection', () => {
      mountIt().vm.$.setupState.unselectAll()
      expect(toggleSelectAll).toHaveBeenCalled()
    })

    it('the render counter ticks when the selection changes', async () => {
      const w = mountIt()
      await w.setProps({ selectedItemIds: [3] })
      expect(w.vm.$.setupState.rendorCount).toBe(2)
    })
  })

  describe('actions by module and mode', () => {
    const actionsOf = (props) =>
      mountIt(props).findComponent({ name: 'BulkActionMenu' }).props('actions')

    it('problem drops merge, spam and resolve but keeps solution', () => {
      const a = actionsOf({ moduleName: 'problem' })
      expect(a).toEqual(expect.arrayContaining(['update', 'close', 'add_solution']))
      expect(a).not.toContain('resolve')
      expect(a).not.toContain('merge')
      expect(a).not.toContain('mark_as_spam')
      expect(a).not.toContain('add_diagnosis')
    })

    it.each(['spam', 'archive'])('%s mode offers neither solution nor diagnosis', (mode) => {
      const a = actionsOf({ mode })
      expect(a).not.toContain('add_solution')
      expect(a).not.toContain('add_diagnosis')
    })

    it('other modules get the plain set', () => {
      expect(actionsOf({ moduleName: 'change' })).toEqual(['update', 'claim', 'assign', 'archive'])
    })
  })
})
