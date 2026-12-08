import { describe, it, expect, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { usePanelTabInfo, approvalPendingNote } from '../usePanelTabInfo'
import { useOpenPanels } from '../useOpenPanels'

const { openPanels, openPanel, closeAll } = useOpenPanels()

const panelFor = (id, moduleName) =>
  openPanels.value.find((p) => p.id === id && p.moduleName === moduleName)

describe('usePanelTabInfo', () => {
  beforeEach(() => closeAll())

  it('labels a tab from the record the module already fetched', async () => {
    openPanel(125, 'project')
    const project = ref({ id: 125, name: 'PRJ-125', subject: 'test opportunity' })
    usePanelTabInfo('project', project)
    await nextTick()
    expect(panelFor(125, 'project')).toMatchObject({
      name: 'PRJ-125',
      subject: 'test opportunity',
    })
  })

  it('falls back to displayName for the id', async () => {
    // A purchase order leaves `name` empty — the reason its tab used to sit on
    // the loading shimmer forever.
    openPanel(133, 'purchase')
    const po = ref({ id: 133, name: '', displayName: 'PO-2608-133', title: 'dmatics' })
    usePanelTabInfo('purchase', po)
    await nextTick()
    expect(panelFor(133, 'purchase')).toMatchObject({
      name: 'PO-2608-133',
      subject: 'dmatics',
    })
  })

  it('never prints the id twice when one field serves as both', async () => {
    openPanel(1, 'purchase')
    const po = ref({ id: 1, displayName: 'PO-1', subject: 'PO-1' })
    usePanelTabInfo('purchase', po)
    await nextTick()
    expect(panelFor(1, 'purchase').subject).toBeNull()
  })

  it('ignores description so authored HTML never reaches the tab', async () => {
    openPanel(2, 'patch')
    const patch = ref({ id: 2, name: 'PATCH-2', description: '<p>rich <b>text</b></p>' })
    usePanelTabInfo('patch', patch)
    await nextTick()
    expect(panelFor(2, 'patch').subject).toBeNull()
  })

  it('leaves the tab unlabelled when the record has no id of any kind', async () => {
    openPanel(3, 'patch')
    const rec = ref({ id: 3, foo: 'bar' })
    usePanelTabInfo('patch', rec)
    await nextTick()
    expect(panelFor(3, 'patch').name).toBeNull()
  })

  it('publishes the chips a module maps, and republishes when they change', async () => {
    openPanel(32, 'request')
    const ticket = ref({ id: 32, name: 'INC-32', subject: 'Down', statusLabel: 'Open' })
    usePanelTabInfo('request', ticket, (r) => ({
      meta: { entries: [{ key: 'status', label: r.statusLabel, color: '#D0021B' }] },
    }))
    await nextTick()
    expect(panelFor(32, 'request').meta.entries).toEqual([
      { key: 'status', label: 'Open', color: '#D0021B' },
    ])

    ticket.value = { ...ticket.value, statusLabel: 'Closed' }
    await nextTick()
    expect(panelFor(32, 'request').meta.entries[0].label).toBe('Closed')
  })

  it('publishes a note alongside the entries when the module maps one', async () => {
    openPanel(5, 'patch')
    const patch = ref({ id: 5, name: 'KB500', approvalStatus: 'not_approved' })
    usePanelTabInfo('patch', patch, (r) => ({
      meta: { entries: [], note: approvalPendingNote(r.approvalStatus, (k) => k) },
    }))
    await nextTick()
    expect(panelFor(5, 'patch').meta.note).toEqual({
      label: 'approval_pending_undecided',
      color: 'var(--secondary-orange)',
    })
  })

  it('does nothing until the record actually has an id', async () => {
    openPanel(9, 'computer')
    const rec = ref({})
    usePanelTabInfo('computer', rec)
    await nextTick()
    expect(panelFor(9, 'computer').name).toBeNull()

    rec.value = { id: 9, displayName: 'HOST-9' }
    await nextTick()
    expect(panelFor(9, 'computer').name).toBe('HOST-9')
  })
})

describe('approvalPendingNote', () => {
  const t = (k) => `t:${k}`

  it('says the decision is still outstanding, in the meta bar’s approval orange', () => {
    expect(approvalPendingNote('not_approved', t)).toEqual({
      label: 't:approval_pending_undecided',
      color: 'var(--secondary-orange)',
    })
    expect(approvalPendingNote('pending', t)).toBeDefined()
  })

  it('is silent once a decision has landed, or when nothing awaits one', () => {
    expect(approvalPendingNote('approved', t)).toBeUndefined()
    expect(approvalPendingNote('declined', t)).toBeUndefined()
    expect(approvalPendingNote(undefined, t)).toBeUndefined()
    expect(approvalPendingNote('', t)).toBeUndefined()
  })
})
