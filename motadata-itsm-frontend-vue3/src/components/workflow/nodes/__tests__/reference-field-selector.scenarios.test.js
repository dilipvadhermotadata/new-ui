// Scenario-based integration reference for the reference-field selector.
// Each top-level describe is one FEATURE AREA; each inner describe is one
// user-facing scenario from its support matrix. Use `mountScenario` to add new
// areas (dropdown, date, user pickers, …) as they gain scenario coverage.
//
// Areas: email ↔ field compatibility (Improvement 45857 and follow-ups).
// Related non-picker scenarios live elsewhere:
//   - load-crash guard for array-wrapped refs → src/data/__tests__/advanced-action.test.js
//   - description rendering of array-wrapped refs → update-action-input.description-label.test.js
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('../helpers/description-format', () => ({
  removeArrayIndexingForDisplay: vi.fn((v) => (v || '').replace(/\[\d+\]/g, '')),
}))
vi.mock('../node-filter-utils', () => ({
  getFilteredReferenceNodes: vi.fn(() => []),
}))
vi.mock('../../helpers/option-map', () => ({
  NODE_TYPE_ICON_MAP: { trigger: 'icon-trigger', action: 'icon-action', loop: 'icon-loop' },
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ReferenceFieldSelector from '../reference-field-selector.vue'
import { getFilteredReferenceNodes } from '../node-filter-utils'

const REQUESTER = {
  dbKey: 'requesterId',
  columnName: 'Requester',
  inputType: 'requester',
  referenceTo: 'user',
}
const CC_EMAILS = {
  dbKey: 'ccEmailSet',
  columnName: 'Cc Emails',
  inputType: 'emails',
  primitiveType: 'string',
  collectionType: 'Set',
}
const USER_EMAIL = {
  dbKey: 'email',
  columnName: 'Email',
  inputType: 'email',
  primitiveType: 'string',
}

function mountScenario({ requestFields, userFields = [], props = {} }) {
  const node = {
    id: 'n1',
    nodeIdentifier: 'reqNode',
    title: 'Request',
    type: 'trigger',
    output: { model: 'request', fields: requestFields },
  }
  getFilteredReferenceNodes.mockReturnValue([node])
  const canvasContext = {
    allNodes: [node],
    selectedNode: {},
    allConnections: [],
    customFieldsFetchedFor: {},
    referenceDataCache: {},
    supportValueReferenceData: {
      models: { request: { fields: requestFields }, user: { fields: userFields } },
    },
    fetchReferenceData: vi.fn(() => Promise.resolve({})),
  }
  const w = mountWithPlugins(ReferenceFieldSelector, {
    props: { valueType: 'string', ...props },
    global: {
      provide: {
        canvasContext,
        workflowContext: { workflow: { moduleName: 'request', type: 'event' } },
      },
    },
  })
  return { w, s: w.vm.$.setupState }
}

const fieldKeys = (s) => s.currentFields.map((f) => f.dbKey)
const lastEmit = (w, evt) => (w.emitted(evt) || []).slice(-1)[0]?.[0]

describe('email reference scenarios (integration reference)', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── Scenario 1 · CC Emails (array) ← single email field, drilled ──────────
  // The cardinality exception shows the drilled leaf; selection is wrapped in
  // an array (no [0] indexing) so the backend still receives a list.
  describe('S1: array email attribute references a single drilled email', () => {
    it('shows the leaf, emits the array-wrapped token and add-array-reference', async () => {
      const { w, s } = mountScenario({
        requestFields: [REQUESTER],
        userFields: [USER_EMAIL],
        props: { inputType: 'emails', isArray: true },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute(REQUESTER)
      await nextTick()
      expect(fieldKeys(s)).toEqual(['email'])

      s.handleSelectAttribute(s.currentFields[0])
      expect(lastEmit(w, 'update:modelValue')).toEqual([
        '$.ReferenceValueRest.{{reqNode.requesterId.email}}',
      ])
      expect(lastEmit(w, 'add-array-reference')).toBe(true)
    })
  })

  // ── Scenario 2 · single email attribute ← array email field ───────────────
  // The collection segment gets [0] appended so a single value resolves.
  describe('S2: single email attribute references an array email field', () => {
    it('offers the collection field and appends [0] on selection', async () => {
      const { w, s } = mountScenario({
        requestFields: [CC_EMAILS],
        props: { inputType: 'email', isArray: false },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['ccEmailSet'])

      s.handleSelectAttribute(s.currentFields[0])
      expect(lastEmit(w, 'update:modelValue')).toBe(
        '$.ReferenceValueRest.{{reqNode.ccEmailSet[0]}}'
      )
    })
  })

  // ── Scenario 3 · the four email input types are interchangeable ────────────
  describe('S3: emails / email / requesterEmail / emailAsText name the same thing', () => {
    const ALL_EMAIL_FIELDS = [
      { dbKey: 'e1', columnName: 'A', inputType: 'emails', primitiveType: 'string' },
      { dbKey: 'e2', columnName: 'B', inputType: 'email', primitiveType: 'string' },
      { dbKey: 'e3', columnName: 'C', inputType: 'requesterEmail', primitiveType: 'string' },
      { dbKey: 'e4', columnName: 'D', inputType: 'emailAsText', primitiveType: 'string' },
    ]
    it.each(['emails', 'email', 'requesterEmail', 'emailAsText'])(
      'a %s target offers all four email-typed fields',
      async (target) => {
        const { s } = mountScenario({
          requestFields: ALL_EMAIL_FIELDS,
          props: { inputType: target },
        })
        s.selectedNodeId = 'reqNode'
        await nextTick()
        expect(fieldKeys(s)).toEqual(['e1', 'e2', 'e3', 'e4'])
      }
    )

    it('interchangeability also holds in condition mode (array operator)', async () => {
      const { s } = mountScenario({
        requestFields: ALL_EMAIL_FIELDS,
        props: { inputType: 'requesterEmail', isCondition: true, isArray: true },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['e1', 'e2', 'e3', 'e4'])
    })
  })

  // ── Scenario 4 · condition with array operator (in / not_in) ───────────────
  // Array operators accept references of ANY cardinality.
  describe('S4: array-operator condition accepts single and array email fields', () => {
    it('offers both cardinalities', async () => {
      const { s } = mountScenario({
        requestFields: [
          CC_EMAILS,
          { dbKey: 'reqEmail', columnName: 'Email', inputType: 'email', primitiveType: 'string' },
        ],
        props: { inputType: 'email', isCondition: true, isArray: true },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['ccEmailSet', 'reqEmail'])
    })
  })

  // ── Scenario 5 · email attribute ← custom TEXT field ───────────────────────
  // An email can live in a free-text field, so text fields are offered to
  // email targets; a single text pick for an array target is array-wrapped.
  describe('S5: email attribute references a custom text field', () => {
    it('offers a root-level text custom field and array-wraps the pick', async () => {
      const textField = {
        dbKey: '321',
        columnName: 'New Text Input',
        inputType: 'text',
        primitiveType: 'string',
        customField: true,
      }
      const { w, s } = mountScenario({
        requestFields: [textField],
        props: { inputType: 'emails', isArray: true },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['321'])

      s.handleSelectAttribute(s.currentFields[0])
      expect(lastEmit(w, 'update:modelValue')).toEqual(['$.ReferenceValueRest.{{reqNode.321}}'])
    })

    it('a SINGLE email target picks a text field as a plain (unwrapped) token', async () => {
      const textField = {
        dbKey: '321',
        columnName: 'New Text Input',
        inputType: 'text',
        primitiveType: 'string',
        customField: true,
      }
      const { w, s } = mountScenario({
        requestFields: [textField],
        props: { inputType: 'email', isArray: false },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['321'])

      s.handleSelectAttribute(s.currentFields[0])
      expect(lastEmit(w, 'update:modelValue')).toBe('$.ReferenceValueRest.{{reqNode.321}}')
    })

    it('offers a drilled text field under a non-email parent', async () => {
      const { s } = mountScenario({
        requestFields: [REQUESTER],
        userFields: [
          { dbKey: 'note', columnName: 'Note', inputType: 'text', primitiveType: 'string' },
        ],
        props: { inputType: 'emails', isArray: true },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute(REQUESTER)
      await nextTick()
      expect(fieldKeys(s)).toEqual(['note'])
    })
  })

  // ── Scenario 6 · email attribute ← untyped field (no inputType) ────────────
  // Only string primitives qualify; untyped long/boolean stay hidden.
  describe('S6: email attribute references untyped string fields', () => {
    it('offers untyped strings and hides untyped non-strings', async () => {
      const { s } = mountScenario({
        requestFields: [
          { dbKey: 'barCode', columnName: 'BarCode', primitiveType: 'string' },
          { dbKey: 'id', columnName: 'Id', primitiveType: 'long' },
        ],
        props: { inputType: 'emails', isArray: true },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['barCode'])
    })

    it('offers drilled untyped string fields too', async () => {
      const { s } = mountScenario({
        requestFields: [REQUESTER],
        userFields: [
          { dbKey: 'externalRef', columnName: 'External Ref', primitiveType: 'string' },
          { dbKey: 'id', columnName: 'Id', primitiveType: 'long' },
        ],
        props: { inputType: 'emails', isArray: true },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute(REQUESTER)
      await nextTick()
      expect(fieldKeys(s)).toEqual(['externalRef'])
    })
  })

  // ── Scenario 7 · reverse: custom TEXT attribute ← email field ──────────────
  describe('S7: text custom field attribute references a drilled email leaf', () => {
    it('offers exactly the email leaf (name-typed and long fields hidden)', async () => {
      const { s } = mountScenario({
        requestFields: [REQUESTER],
        userFields: [
          USER_EMAIL,
          { dbKey: 'name', columnName: 'Name', inputType: 'name', primitiveType: 'string' },
          { dbKey: 'id', columnName: 'Id', primitiveType: 'long' },
        ],
        props: { inputType: 'text', field: { isCustomField: true } },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute(REQUESTER)
      await nextTick()
      expect(fieldKeys(s)).toEqual(['email'])
    })

    it('offers a root-level email field to a text target', async () => {
      const { s } = mountScenario({
        requestFields: [
          { dbKey: 'reqEmail', columnName: 'Email', inputType: 'email', primitiveType: 'string' },
        ],
        props: { inputType: 'text', field: { isCustomField: true } },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['reqEmail'])
    })

    // text↔text is NOT part of the email exception (one side must be a real
    // email type) — a drilled text field stays hidden for a text target.
    it('does NOT offer a drilled text field to a text target', async () => {
      const { s } = mountScenario({
        requestFields: [REQUESTER],
        userFields: [
          { dbKey: 'note', columnName: 'Note', inputType: 'text', primitiveType: 'string' },
        ],
        props: { inputType: 'text', field: { isCustomField: true } },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      s.handleSelectAttribute(REQUESTER)
      await nextTick()
      expect(fieldKeys(s)).toEqual([])
    })
  })

  // ── Scenario 8 · reverse with cardinality: text (single) ← CC Emails ──────
  describe('S8: single text attribute references an array email field', () => {
    it('offers Cc Emails and appends [0] on selection', async () => {
      const { w, s } = mountScenario({
        requestFields: [CC_EMAILS],
        props: { inputType: 'text', field: { isCustomField: true } },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['ccEmailSet'])

      s.handleSelectAttribute(s.currentFields[0])
      expect(lastEmit(w, 'update:modelValue')).toBe(
        '$.ReferenceValueRest.{{reqNode.ccEmailSet[0]}}'
      )
    })
  })

  // ── Scenario 9 · negative: other typed string fields stay hidden ───────────
  // subject/description/name/contactNo are real input types — an email target
  // must NOT offer them even though they are strings.
  describe('S9: email attribute does not offer non-email typed string fields', () => {
    it('hides subject, description, name and contactNo', async () => {
      const { s } = mountScenario({
        requestFields: [
          {
            dbKey: 'subject',
            columnName: 'Subject',
            inputType: 'subject',
            primitiveType: 'string',
          },
          {
            dbKey: 'description',
            columnName: 'Description',
            inputType: 'description',
            primitiveType: 'string',
          },
          { dbKey: 'name', columnName: 'Name', inputType: 'name', primitiveType: 'string' },
          {
            dbKey: 'contactNo',
            columnName: 'Contact No',
            inputType: 'contactNo',
            primitiveType: 'string',
          },
          USER_EMAIL,
        ],
        props: { inputType: 'emails', isArray: true },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['email'])
    })
  })

  // ── Scenario 10 · negative: strict cardinality outside email pairs ─────────
  // A single-value condition operator on a non-email type still requires the
  // field's cardinality to match.
  describe('S10: single-operator condition keeps strict cardinality for non-email types', () => {
    it('hides the collection dropdown for a single dropdown target', async () => {
      const { s } = mountScenario({
        requestFields: [
          { dbKey: 'd1', columnName: 'Single', inputType: 'dropdown', primitiveType: 'string' },
          {
            dbKey: 'd2',
            columnName: 'Multi',
            inputType: 'dropdown',
            primitiveType: 'string',
            collectionType: 'List',
          },
        ],
        props: { inputType: 'dropdown', isCondition: true, isArray: false },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['d1'])
    })

    // The email cardinality exception applies to ACTIONS only — a single-value
    // condition operator stays strict even for email pairs.
    it('hides the array email field for a single-operator email condition', async () => {
      const { s } = mountScenario({
        requestFields: [
          CC_EMAILS,
          { dbKey: 'reqEmail', columnName: 'Email', inputType: 'email', primitiveType: 'string' },
        ],
        props: { inputType: 'email', isCondition: true, isArray: false },
      })
      s.selectedNodeId = 'reqNode'
      await nextTick()
      expect(fieldKeys(s)).toEqual(['reqEmail'])
    })
  })
})

// ── Area: record-id references (enable/disable announcement) ────────────────
// A node's own `id` column carries no inputType, so an `inputType`-scoped picker
// could never reach it. Dropping inputType instead would expose EVERY node's id.
describe('record-id reference scenarios', () => {
  const ANNOUNCEMENT_FIELDS = [
    { columnName: 'Announcement ID', primitiveType: 'long', dbKey: 'id' },
    {
      columnName: 'Announcement Subject',
      primitiveType: 'string',
      inputType: 'name',
      dbKey: 'name',
    },
    { columnName: 'Start Date', primitiveType: 'long', inputType: 'dateTime', dbKey: 'startTime' },
  ]
  const REQUEST_FIELDS = [
    { columnName: 'Id', primitiveType: 'long', dbKey: 'id' },
    { columnName: 'Subject', primitiveType: 'string', inputType: 'subject', dbKey: 'subject' },
  ]

  function mountRecordIdScenario({ model, fields, props = {} }) {
    const node = {
      id: 'n1',
      nodeIdentifier: 'srcNode',
      title: 'Create Announcement',
      type: 'action',
      output: { model, fields },
    }
    getFilteredReferenceNodes.mockReturnValue([node])
    const w = mountWithPlugins(ReferenceFieldSelector, {
      props: { valueType: 'long', inputType: 'announcement', ...props },
      global: {
        provide: {
          canvasContext: {
            allNodes: [node],
            selectedNode: {},
            allConnections: [],
            customFieldsFetchedFor: {},
            referenceDataCache: {},
            supportValueReferenceData: {
              models: {
                announcement: { fields: ANNOUNCEMENT_FIELDS },
                request: { fields: REQUEST_FIELDS },
              },
            },
            fetchReferenceData: vi.fn(() => Promise.resolve({})),
          },
          workflowContext: { workflow: { moduleName: 'request', type: 'event' } },
        },
      },
    })
    return { w, s: w.vm.$.setupState }
  }

  beforeEach(() => vi.clearAllMocks())

  it('offers the announcement id when the target asks for an announcement', async () => {
    const { s } = mountRecordIdScenario({
      model: 'announcement',
      fields: ANNOUNCEMENT_FIELDS,
    })
    s.selectedNodeId = 'srcNode'
    await nextTick()
    expect(fieldKeys(s)).toEqual(['id'])
  })

  it('hides a different model’s id — the guard is the node output model, not the field', async () => {
    const { s } = mountRecordIdScenario({ model: 'request', fields: REQUEST_FIELDS })
    s.selectedNodeId = 'srcNode'
    await nextTick()
    expect(fieldKeys(s)).not.toContain('id')
  })

  it('still excludes typed announcement fields that do not match', async () => {
    const { s } = mountRecordIdScenario({
      model: 'announcement',
      fields: ANNOUNCEMENT_FIELDS,
    })
    s.selectedNodeId = 'srcNode'
    await nextTick()
    // startTime is a long too, but its dateTime inputType is not `announcement`
    expect(fieldKeys(s)).not.toContain('startTime')
    expect(fieldKeys(s)).not.toContain('name')
  })

  it('emits the node-scoped reference token for the picked id', async () => {
    const { w, s } = mountRecordIdScenario({
      model: 'announcement',
      fields: ANNOUNCEMENT_FIELDS,
    })
    s.selectedNodeId = 'srcNode'
    await nextTick()
    s.handleSelectAttribute(s.currentFields[0])
    expect(lastEmit(w, 'update:modelValue')).toBe('$.ReferenceValueRest.{{srcNode.id}}')
  })

  it('leaves an inputType-less picker unrestricted', async () => {
    const { s } = mountRecordIdScenario({
      model: 'announcement',
      fields: ANNOUNCEMENT_FIELDS,
      props: { inputType: undefined },
    })
    s.selectedNodeId = 'srcNode'
    await nextTick()
    expect(fieldKeys(s)).toEqual(['id', 'startTime'])
  })
})
