/**
 * Test type: Component — document-signers-list.vue
 * Display resolvers, signer-type merges and technician backfill, with a
 * parameter-aware i18n mock so the resolved owner text is observable.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const ctl = vi.hoisted(() => ({ technician: vi.fn(() => null), fromUsers: [] }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${p.owner ?? p.resource}` : k),
    tc: (k) => k,
  }),
}))

vi.mock('@/modules/approval/approval-api.js', () => ({
  getSupportDataApi: vi.fn(async () => ({
    actions: [{ fieldDetailsMap: { fromUsers: ctl.fromUsers } }],
  })),
}))

vi.mock('@/components/sortable/sortable-list.vue', () => ({
  default: {
    name: 'SortableList',
    props: ['modelValue'],
    template:
      '<div><template v-for="item in modelValue" :key="item.id"><slot name="item" :item="item" /></template></div>',
  },
}))

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['modelValue', 'disabled', 'canDelete'],
    template: '<div class="inline"><slot name="item-renderer" /></div>',
  },
}))

vi.mock('@/modules/digital-signature/components/set-signer-modal.vue', () => ({
  default: { name: 'SetSignerModal', template: '<div />' },
}))

vi.mock('@/state/technician/technicianStore', () => ({
  useTechnicianStore: () => ({ technician: ctl.technician }),
}))

import List from '../document-signers-list.vue'

const sig = (id, o = {}) => ({
  id,
  type: 'ExternalUserSignerConfig',
  order: 1,
  name: '',
  email: '',
  role: `Signer ${id}`,
  signerAlias: `Signer ${id}`,
  ...o,
})

const wrappers = []
function build(props = {}, global = {}) {
  setActivePinia(createPinia())
  const w = mount(List, {
    props: { module: 'request', signers: [sig('1')], openSignerPanelKey: '1', ...props },
    global,
  })
  wrappers.push(w)
  return w
}
const lastSigners = (w) => w.emitted('update:signers').at(-1)[0]

describe('document-signers-list behaviour', () => {
  beforeEach(() => {
    ctl.technician = vi.fn(() => null)
    ctl.fromUsers = []
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
  })

  describe('display resolvers', () => {
    it('shows the owner name/email text for a referenced-user signer', () => {
      const w = build()
      const s = { type: 'ReferencedUserSignerConfig', referenceUser: 'department_head' }
      expect(w.vm.getSignerDisplayName(s)).toBe('owner_name:Department Head')
      expect(w.vm.getSignerDisplayEmail(s)).toBe('owner_email:Department Head')
    })

    it('prefers the typed name of a custom-field signer', () => {
      const w = build()
      expect(w.vm.getSignerDisplayName({ type: 'CustomFieldSignerConfig', name: ' Bob ' })).toBe(
        'Bob'
      )
    })

    it('falls back to the sourceLabel when the custom-field name is empty', () => {
      const w = build()
      const s = { type: 'CustomFieldSignerConfig', name: '  ', sourceLabel: 'Requester' }
      expect(w.vm.getSignerDisplayName(s)).toBe('owner_name:Requester')
      expect(w.vm.getSignerDisplayEmail(s)).toBe('owner_email:Requester')
    })

    it('returns empty text for a custom-field signer with no source at all', () => {
      const w = build()
      const s = { type: 'CustomFieldSignerConfig', name: '' }
      expect(w.vm.getSignerDisplayName(s)).toBe('')
      expect(w.vm.getSignerDisplayEmail(s)).toBe('')
    })

    it('resolves a custom-field source from the fromUsers lookup', async () => {
      ctl.fromUsers = [{ referencedField: 'reqMgr', displayName: 'Requester Manager' }]
      const w = build()
      await flushPromises()
      const s = { type: 'CustomFieldSignerConfig', value: 'reqMgr', sourceLabel: 'x' }
      expect(w.vm.getSignerDisplayName(s)).toBe('owner_name:Requester Manager')
      expect(w.vm.getSignerDisplayEmail(s)).toBe('owner_email:Requester Manager')
    })

    it('uses the custom-field name as the email source when no label exists', () => {
      const w = build()
      const s = { type: 'CustomFieldSignerConfig', name: 'Zed' }
      expect(w.vm.getSignerDisplayEmail(s)).toBe('owner_email:Zed')
    })

    it('resolves a system user from signerOptions, preferring the signer own name', () => {
      const w = build({
        signerOptions: [{ value: 7, label: 'Opt Name', email: 'opt@x.com' }],
      })
      const s = { type: 'SystemUserSignerConfig', userId: 7 }
      expect(w.vm.getSignerDisplayName(s)).toBe('Opt Name')
      expect(w.vm.getSignerDisplayName({ ...s, name: 'Own' })).toBe('Own')
      expect(w.vm.getSignerDisplayEmail(s)).toBe('opt@x.com')
    })

    it('falls back to the signer email when the option has none', () => {
      const w = build({ signerOptions: [{ id: 7, name: 'N' }] })
      expect(
        w.vm.getSignerDisplayEmail({ type: 'SystemUserSignerConfig', userId: 7, email: 'me@x.com' })
      ).toBe('me@x.com')
    })

    it('falls back to the technician store when no option matches', () => {
      ctl.technician = vi.fn(() => ({ name: 'Tech', email: 't@x.com' }))
      const w = build()
      const s = { type: 'SystemUserSignerConfig', userId: 9 }
      expect(w.vm.getSignerDisplayName(s)).toBe('Tech')
      expect(w.vm.getSignerDisplayEmail(s)).toBe('t@x.com')
    })

    it('returns empty text when neither options nor store know the user', () => {
      const w = build()
      expect(w.vm.getSignerDisplayName({ type: 'SystemUserSignerConfig', userId: 9 })).toBe('')
      expect(w.vm.getSignerDisplayName({ type: 'SystemUserSignerConfig', userId: '' })).toBe('')
    })

    it('returns empty strings for a missing signer', () => {
      const w = build()
      expect(w.vm.getSignerDisplayName(null)).toBe('')
      expect(w.vm.getSignerDisplayEmail(null)).toBe('')
      expect(w.vm.isSignerFieldEditable(null)).toBe(false)
      expect(w.vm.getSignerEmailRules(null)).toBeUndefined()
      expect(w.vm.hasSignerDataApplied(null)).toBe(false)
      expect(w.vm.isExternalSigner(null)).toBe(false)
    })

    it('uses the alias, then the display name, as the header text', () => {
      const w = build()
      expect(w.vm.getSignerHeaderDisplay({ signerAlias: ' Boss ', name: 'N' })).toBe('Boss')
      expect(w.vm.getSignerHeaderDisplay({ name: 'N' })).toBe('N')
      expect(w.vm.getSignerHeaderDisplay({})).toBe('')
    })
  })

  describe('hasSignerDataApplied', () => {
    it.each([
      [{ type: 'CustomFieldSignerConfig', value: 'a' }, true],
      [{ type: 'CustomFieldSignerConfig', customField: true }, true],
      [{ type: 'CustomFieldSignerConfig' }, false],
      [{ type: 'ReferencedUserSignerConfig', referenceUser: 'department_head' }, true],
      [{ type: 'ReferencedUserSignerConfig' }, false],
      [{ type: 'ExternalUserSignerConfig', email: 'a@b.c' }, true],
      [{ type: 'ExternalUserSignerConfig' }, false],
    ])('%o -> %s', (signer, expected) => {
      expect(build().vm.hasSignerDataApplied(signer)).toBe(expected)
    })
  })

  describe('onSetSignerAdd', () => {
    it.each([
      [
        'CustomFieldSignerConfig',
        { value: 'reqMgr', customField: true, displayLabel: 'Req' },
        { value: 'reqMgr', customField: true, sourceLabel: 'Req', name: '', email: '' },
      ],
      [
        'CustomFieldSignerConfig',
        { value: 'reqMgr', customField: true },
        { sourceLabel: '', name: '', email: '' },
      ],
      [
        'ReferencedUserSignerConfig',
        { referenceUser: 'department_head', displayLabel: 'DH' },
        { referenceUser: 'department_head', sourceLabel: 'DH', name: '', email: '' },
      ],
      [
        'ReferencedUserSignerConfig',
        { referenceUser: 'department_head' },
        { sourceLabel: '', name: '', email: '' },
      ],
      [
        'ExternalUserSignerConfig',
        { displayLabel: 'Ext', displayEmail: 'e@x.com' },
        { name: 'Ext', email: 'e@x.com' },
      ],
      ['ExternalUserSignerConfig', {}, { name: 'keep', email: 'keep@x.com' }],
    ])('merges a %s payload %o', (type, extra, expected) => {
      const w = build({ signers: [sig('1', { name: 'keep', email: 'keep@x.com' })] })
      w.vm.openSetSignerModal(w.props('signers')[0])
      w.vm.onSetSignerAdd({ type, ...extra })
      expect(lastSigners(w)[0]).toMatchObject({ type, ...expected, anchorString: 'signature_1' })
    })

    it('ignores a payload without a type or without a selected signer', () => {
      const w = build()
      w.vm.onSetSignerAdd({ type: 'ExternalUserSignerConfig' })
      w.vm.openSetSignerModal(w.props('signers')[0])
      w.vm.onSetSignerAdd({})
      w.vm.onSetSignerAdd(null)
      const calls = (w.emitted('update:signers') || []).length
      expect(calls).toBe(0)
    })
  })

  describe('payload serialisation (immediate watcher)', () => {
    it.each([
      ['ExternalUserSignerConfig', { name: 'A', email: 'a@x.com' }],
      ['CustomFieldSignerConfig', { value: 'v', customField: true }],
      ['ReferencedUserSignerConfig', { referenceUser: 'department_head' }],
      ['SystemUserSignerConfig', { userId: 4, name: 'N', email: 'e@x.com' }],
      ['UnknownType', { signingOrder: 3, anchorString: 'a3' }],
    ])('mounts cleanly for a %s signer with and without alias', (type, extra) => {
      const errors = []
      const config = { config: { errorHandler: (e) => errors.push(e) } }
      build({ signers: [sig('1', { type, ...extra, signerAlias: 'Al' })] }, config)
      build({ signers: [sig('2', { type, ...extra, signerAlias: '', role: '' })] }, config)
      expect(errors).toEqual([])
    })

    it('tolerates a non-array signers prop', () => {
      const errors = []
      build({ signers: null }, { config: { errorHandler: (e) => errors.push(e) } })
      expect(errors).toEqual([])
    })
  })

  describe('alias backfill', () => {
    it('writes a default alias for a signer whose alias is blank', async () => {
      const w = build({ signers: [sig('1', { signerAlias: '', name: 'Nina' })] })
      await flushPromises()
      expect(lastSigners(w)[0].signerAlias).toBe('Nina')
    })

    it('leaves a signer with nothing to display alone', async () => {
      const w = build({ signers: [sig('1', { signerAlias: '', role: '' })] })
      await flushPromises()
      expect(w.emitted('update:signers')).toBeUndefined()
    })
  })

  describe('technician-resolve backfill', () => {
    const sys = { type: 'SystemUserSignerConfig', userId: 5, signerAlias: 'x' }

    it('fills name and email from the technician on mount', () => {
      ctl.technician = vi.fn(() => ({ name: 'Tom', email: 'tom@x.com' }))
      const w = build({ signers: [sig('1', sys)] })
      expect(lastSigners(w)[0]).toMatchObject({ name: 'Tom', email: 'tom@x.com' })
    })

    it('defaults the missing half to an empty string', () => {
      ctl.technician = vi.fn(() => ({ name: 'Tom' }))
      const w = build({ signers: [sig('1', sys)] })
      expect(lastSigners(w)[0]).toMatchObject({ name: 'Tom', email: '' })
    })

    it('does not update when the technician has neither name nor email', () => {
      ctl.technician = vi.fn(() => ({ name: '', email: '' }))
      const w = build({ signers: [sig('1', sys)] })
      expect(w.emitted('update:signers')).toBeUndefined()
    })

    it('does not update when the technician is unknown', () => {
      const w = build({ signers: [sig('1', sys)] })
      expect(w.emitted('update:signers')).toBeUndefined()
    })

    it('skips resolution in preview mode', () => {
      ctl.technician = vi.fn(() => ({ name: 'Tom', email: 'tom@x.com' }))
      const w = build({ signers: [sig('1', sys)], isPreview: true })
      expect(w.emitted('update:signers')).toBeUndefined()
    })

    it('leaves a signer that already has a name untouched', () => {
      ctl.technician = vi.fn(() => ({ name: 'Tom', email: 'tom@x.com' }))
      const w = build({ signers: [sig('1', { ...sys, name: 'Has', email: 'h@x.com' })] })
      expect(w.emitted('update:signers')).toBeUndefined()
    })
  })

  describe('row clicks', () => {
    it('toggles the panel when the name area is clicked', () => {
      const w = build({ openSignerPanelKey: null })
      w.vm.onSignerNameAreaClick('1', { stopPropagation: vi.fn() })
      expect(w.emitted('update:openSignerPanelKey').at(-1)[0]).toBe('1')
    })

    it('does not toggle while that signer is being edited inline', () => {
      const w = build({ openSignerPanelKey: null })
      w.vm.onInlineEditEditing('1', true)
      const event = { stopPropagation: vi.fn() }
      w.vm.onSignerNameAreaClick('1', event)
      expect(event.stopPropagation).toHaveBeenCalled()
      expect(w.emitted('update:openSignerPanelKey')).toBeUndefined()
    })

    it('clicking the rendered name area toggles through the DOM', async () => {
      const w = build({ openSignerPanelKey: null })
      await w.find('.self-stretch').trigger('click')
      expect(w.emitted('update:openSignerPanelKey').at(-1)[0]).toBe('1')
    })
  })

  describe('delete bookkeeping', () => {
    it('moves the open panel when the open (non-active) signer is deleted', () => {
      const w = build({
        signers: [sig('1'), sig('2')],
        activeSignerId: '1',
        openSignerPanelKey: '2',
      })
      w.vm.removeSigner(sig('2'))
      w.vm.confirmRemoveSigner()
      expect(w.emitted('update:openSignerPanelKey').at(-1)[0]).toBe('1')
      expect(w.emitted('update:activeSignerId')).toBeUndefined()
    })

    it('does nothing when confirming with no pending signer', () => {
      const w = build({ signers: [sig('1'), sig('2')] })
      w.vm.confirmRemoveSigner()
      expect(w.emitted('update:signers')).toBeUndefined()
    })

    it('closes the dialog without emitting when the signer is no longer in the list', () => {
      const w = build({ signers: [sig('1'), sig('2')] })
      w.vm.removeSigner(sig('ghost'))
      w.vm.confirmRemoveSigner()
      expect(w.vm.showDeleteConfirm).toBe(false)
      expect(w.emitted('update:signers')).toBeUndefined()
    })

    it('resetSigner ignores a signer that is not in the list', () => {
      const w = build()
      w.vm.resetSigner(sig('ghost'))
      expect(w.emitted('update:signers')).toBeUndefined()
    })
  })

  describe('fetchFromUsers', () => {
    it('survives an API failure', async () => {
      const { getSupportDataApi } = await import('@/modules/approval/approval-api.js')
      getSupportDataApi.mockRejectedValueOnce(new Error('x'))
      const w = build()
      await flushPromises()
      expect(w.vm.getSignerDisplayName({ type: 'CustomFieldSignerConfig', value: 'a' })).toBe('')
    })

    it('does not fetch in preview', async () => {
      const { getSupportDataApi } = await import('@/modules/approval/approval-api.js')
      getSupportDataApi.mockClear()
      build({ isPreview: true })
      await flushPromises()
      expect(getSupportDataApi).not.toHaveBeenCalled()
    })
  })
})
