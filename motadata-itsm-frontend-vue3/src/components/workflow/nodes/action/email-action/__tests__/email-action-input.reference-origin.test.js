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
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import EmailActionInput from '../email-action-input.vue'

const TOKEN = '$.ReferenceValueRest.{{node-trigger-1785221630835.requesterId.email}}'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request' },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseModel = (overrides = {}) => ({
  emails: [],
  ccEmails: [],
  technicianGroups: [],
  subject: '',
  content: '',
  ...overrides,
})

const mountWith = (modelOverrides = {}) =>
  shallowMountWithPlugins(EmailActionInput, {
    props: {
      modelValue: baseModel(modelOverrides),
      useEmailContent: true,
      takeEmails: true,
      useCcEmail: true,
    },
    global: { provide: buildProvide() },
  })

const lastEmit = (w) => w.emitted('update:modelValue').at(-1)[0]

const directRow = (emails) => ({ guid: 'gd', value: emails, valueOriginType: 'direct' })
const referenceRow = (guid, value = TOKEN) => ({ guid, value, valueOriginType: 'reference' })

describe('email-action-input.vue — email/cc rows with references', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('rows resolution from the model', () => {
    it('seeds a single empty direct row when the model is empty', () => {
      const s = mountWith().vm.$.setupState
      expect(s.emails).toEqual([expect.objectContaining({ value: [], valueOriginType: 'direct' })])
      expect(s.ccEmails).toEqual([
        expect.objectContaining({ value: [], valueOriginType: 'direct' }),
      ])
    })

    it('passes rows straight through when the model already holds them', () => {
      const rows = [directRow(['a@b.com']), referenceRow('g2')]
      const s = mountWith({ emails: rows }).vm.$.setupState
      expect(s.emails).toEqual(rows)
    })

    it('re-reads the model instead of freezing the rows seen on first render', async () => {
      const w = mountWith()
      expect(w.vm.$.setupState.emails[0].value).toEqual([])

      // modelValue arrives late — the node config resolves after this component mounts
      const rows = [referenceRow('g9')]
      await w.setProps({ modelValue: baseModel({ emails: rows }) })

      expect(w.vm.$.setupState.emails).toEqual(rows)
    })

    it('supports one direct row plus MULTIPLE reference rows at once', () => {
      const rows = [
        directRow(['a@b.com', 'c@d.com']),
        referenceRow('g2', '$.ReferenceValueRest.{{n.email1}}'),
        referenceRow('g3', '$.ReferenceValueRest.{{n.email2}}'),
      ]
      const s = mountWith({ emails: rows }).vm.$.setupState
      expect(s.emails).toHaveLength(3)
      expect(s.emails.filter((r) => r.valueOriginType === 'reference')).toHaveLength(2)
    })

    it('accepts an array-wrapped reference value (is-array drawer pick)', () => {
      const rows = [referenceRow('g2', [TOKEN])]
      const s = mountWith({ ccEmails: rows }).vm.$.setupState
      expect(s.ccEmails).toEqual(rows)
    })
  })

  describe('legacy model shapes are wrapped into rows', () => {
    it('wraps a flat direct email array', () => {
      const s = mountWith({ emails: ['a@b.com'] }).vm.$.setupState
      expect(s.emails).toEqual([
        expect.objectContaining({ value: ['a@b.com'], valueOriginType: 'direct' }),
      ])
    })

    it('wraps a legacy emailReference string into a reference row', () => {
      const s = mountWith({ emails: [], emailReference: TOKEN }).vm.$.setupState
      expect(s.emails).toEqual([
        expect.objectContaining({ value: TOKEN, valueOriginType: 'reference' }),
      ])
    })

    it('wraps flat emails AND a reference into two rows (direct first)', () => {
      const s = mountWith({ emails: ['a@b.com'], emailReference: TOKEN }).vm.$.setupState
      expect(s.emails).toEqual([
        expect.objectContaining({ value: ['a@b.com'], valueOriginType: 'direct' }),
        expect.objectContaining({ value: TOKEN, valueOriginType: 'reference' }),
      ])
    })

    it('wraps a legacy ccEmailReference for the cc field the same way', () => {
      const s = mountWith({ ccEmails: [], ccEmailReference: TOKEN }).vm.$.setupState
      expect(s.ccEmails).toEqual([
        expect.objectContaining({ value: TOKEN, valueOriginType: 'reference' }),
      ])
    })
  })

  describe('writing rows to the model', () => {
    it('emits the rows array under the emails key', () => {
      const w = mountWith()
      const rows = [directRow(['x@y.com']), referenceRow('g2')]
      w.vm.$.setupState.emails = rows
      expect(lastEmit(w).emails).toEqual(rows)
    })

    it('emits the rows array under the ccEmails key', () => {
      const w = mountWith()
      const rows = [referenceRow('g2')]
      w.vm.$.setupState.ccEmails = rows
      expect(lastEmit(w).ccEmails).toEqual(rows)
    })

    it('normalizes undefined to an empty array', () => {
      const w = mountWith()
      w.vm.$.setupState.emails = undefined
      expect(lastEmit(w).emails).toEqual([])
    })
  })

  describe('validation across email / cc / technician group', () => {
    it('requires emails when cc and technician groups are empty', () => {
      const s = mountWith().vm.$.setupState
      expect(s.emailsValidation.required).toBe(true)
      expect(s.emailsValidation.required_collection).toBe(true)
    })

    it('a filled reference row satisfies the emails requirement for cc', () => {
      const s = mountWith({ emails: [referenceRow('g2')] }).vm.$.setupState
      expect(s.ccEmailValidation.required).toBe(false)
    })

    it('a filled cc reference row lifts the emails requirement', () => {
      const s = mountWith({ ccEmails: [referenceRow('g2')] }).vm.$.setupState
      expect(s.emailsValidation.required).toBe(false)
    })

    it('a technician group reference string lifts the emails requirement', () => {
      const s = mountWith({ technicianGroups: '$.ReferenceValueRest.{{n.group}}' }).vm.$.setupState
      expect(s.emailsValidation.required).toBe(false)
    })

    it('an empty seeded row does not count as a value', () => {
      const s = mountWith({ emails: [directRow([])] }).vm.$.setupState
      expect(s.hasEmails).toBe(false)
    })

    it('a blank reference row does not count as a value', () => {
      const s = mountWith({ emails: [referenceRow('g2', '   ')] }).vm.$.setupState
      expect(s.hasEmails).toBe(false)
    })
  })
})
