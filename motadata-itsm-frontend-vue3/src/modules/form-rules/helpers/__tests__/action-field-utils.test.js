import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/form', () => ({
  buildInputTypeForField: vi.fn((field) => field.inputType || 'text'),
  buildValueTypeForField: vi.fn(() => 'string'),
  getAdditionalFieldProps: vi.fn(() => ({})),
}))

import { generateId } from '@utils/id'
import {
  showHideOptionsUnSupportedSystemFields,
  getActionFields,
  transformCustomFieldForAction,
} from '../action-field-utils'

describe('showHideOptionsUnSupportedSystemFields', () => {
  it('is an array', () => {
    expect(Array.isArray(showHideOptionsUnSupportedSystemFields)).toBe(true)
  })

  it('includes task_duration', () => {
    expect(showHideOptionsUnSupportedSystemFields).toContain('task_duration')
  })

  it('includes attachment', () => {
    expect(showHideOptionsUnSupportedSystemFields).toContain('attachment')
  })

  it('includes subject', () => {
    expect(showHideOptionsUnSupportedSystemFields).toContain('subject')
  })
})

describe('getActionFields', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(generateId).mockReturnValue('mock-id')
  })

  it('returns empty array when resourceFields is falsy', () => {
    const result = getActionFields('request', null)
    expect(result).toEqual([])
  })

  it('returns empty array when resourceFields is empty', () => {
    const result = getActionFields('request', [])
    expect(result).toEqual([])
  })

  it('filters out excluded field types (section, label, api)', () => {
    const fields = [
      { id: 1, type: 'section', title: 'Sec' },
      { id: 2, type: 'label', title: 'Lbl' },
      { id: 3, type: 'api', title: 'Api' },
      { id: 4, type: 'text', title: 'Name', isSystemField: true, paramName: 'name' },
    ]
    const result = getActionFields('request', fields)
    expect(result).toHaveLength(1)
    expect(result[0].paramName).toBe('name')
  })

  it('transforms each non-excluded field', () => {
    const fields = [
      { id: 1, type: 'text', title: 'Subject', isSystemField: true, paramName: 'subject' },
    ]
    const result = getActionFields('request', fields)
    expect(result[0]).toHaveProperty('id', 1)
    expect(result[0]).toHaveProperty('name', 'Subject')
  })
})

describe('transformCustomFieldForAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('maps system field paramName directly', () => {
    const field = {
      id: 10,
      title: 'Status',
      isSystemField: true,
      paramName: 'statusId',
      inputType: 'dropdown',
      type: 'dropdown',
    }
    const result = transformCustomFieldForAction(field)
    expect(result.paramName).toBe('statusId')
    expect(result.isSystemField).toBe(true)
  })

  it('uses String(id) as paramName for custom fields', () => {
    const field = {
      id: 42,
      title: 'Custom Field',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'text',
      type: 'text',
    }
    const result = transformCustomFieldForAction(field)
    expect(result.paramName).toBe('42')
  })

  it('maps date inputType for end_date system field', () => {
    const field = {
      id: 1,
      title: 'End Date',
      isSystemField: true,
      paramName: 'end_date',
      inputType: 'end_date',
      type: 'date',
    }
    const result = transformCustomFieldForAction(field)
    expect(result.inputType).toBe('date')
  })

  it('returns to/from fieldActionTypeOptions when supportData matches with compatible type', () => {
    const field = {
      id: 1,
      title: 'Technician',
      isSystemField: true,
      paramName: 'technicianId',
      inputType: 'technician',
      type: 'technician',
    }
    const supportData = [
      {
        value: 'request.technicianId',
        inputType: 'technician',
        fieldDetailsOptions: [{ label: 'Some Option', value: 1, key: 'requester.technicianId' }],
      },
    ]
    const result = transformCustomFieldForAction(field, supportData)
    const keys = result.fieldActionTypeOptions.map((o) => o.key)
    expect(keys).toContain('to')
    expect(keys).toContain('from')
  })

  it('returns only to option when supportData has no fieldDetailsOptions', () => {
    const field = {
      id: 1,
      title: 'Subject',
      isSystemField: true,
      paramName: 'subject',
      inputType: 'text',
      type: 'text',
    }
    const supportData = [{ value: 'request.subject', inputType: 'text', fieldDetailsOptions: [] }]
    const result = transformCustomFieldForAction(field, supportData)
    const keys = result.fieldActionTypeOptions.map((o) => o.key)
    expect(keys).toEqual(['to'])
  })

  it('returns only to option when no supportData match', () => {
    const field = {
      id: 1,
      title: 'Subject',
      isSystemField: true,
      paramName: 'subject',
      inputType: 'text',
      type: 'text',
    }
    const result = transformCustomFieldForAction(field, [])
    const keys = result.fieldActionTypeOptions.map((o) => o.key)
    expect(keys).toEqual(['to'])
  })

  it('has a key property generated via generateId', () => {
    vi.mocked(generateId).mockReturnValue('test-key')
    const field = {
      id: 1,
      title: 'F',
      isSystemField: false,
      paramName: 'f',
      inputType: 'text',
      type: 'text',
    }
    const result = transformCustomFieldForAction(field)
    expect(result.key).toBe('test-key')
  })
})

// UFM_001 — User Field Mapping via Form Rules
describe('transformCustomFieldForAction — UFM_001 from-mapping', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const target = (paramName, inputType) => ({
    id: 1,
    title: paramName,
    isSystemField: true,
    paramName,
    inputType,
    type: inputType,
  })

  it('aggregates fieldDetailsOptions from EVERY matching qualification, not just the first', () => {
    // Use categoryId here — locationId / departmentId targets restrict
    // sources to the requester side (see the dedicated test below), so the
    // generic aggregation behaviour is tested against a paramName that
    // isn't subject to that filter.
    const field = target('categoryId', 'category')
    const supportData = [
      {
        value: 'request.categoryId',
        inputType: 'category',
        groupName: 'request_fields',
        fieldDetailsOptions: [{ key: 'request.categoryId', text: 'Request Category' }],
      },
      {
        value: 'requester.categoryId',
        inputType: 'category',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.categoryId', text: 'Requester Category' }],
      },
    ]
    const result = transformCustomFieldForAction(field, supportData)
    const keys = result.fieldDetailsOptions.map((o) => o.key)
    expect(keys).toEqual(expect.arrayContaining(['request.categoryId', 'requester.categoryId']))
  })

  // User-reported: Location and Department targets must offer only the
  // cross-module requester source. The same-module source (request.locationId
  // → request.locationId) is a self-reference and useless.
  it('drops request-side sources for the system Location target', () => {
    const field = target('locationId', 'location')
    const supportData = [
      {
        value: 'request.locationId',
        inputType: 'location',
        groupName: 'request_fields',
        fieldDetailsOptions: [{ key: 'request.locationId', text: 'Request Location' }],
      },
      {
        value: 'requester.locationId',
        inputType: 'location',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.locationId', text: 'Requester Location' }],
      },
    ]
    const result = transformCustomFieldForAction(field, supportData)
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['requester.locationId'])
  })

  it('drops request-side sources for the system Department target', () => {
    const field = target('departmentId', 'department')
    const supportData = [
      {
        value: 'request.departmentId',
        inputType: 'department',
        groupName: 'request_fields',
        fieldDetailsOptions: [{ key: 'request.departmentId', text: 'Request Department' }],
      },
      {
        value: 'requester.departmentId',
        inputType: 'department',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.departmentId', text: 'Requester Department' }],
      },
    ]
    const result = transformCustomFieldForAction(field, supportData)
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['requester.departmentId'])
  })

  it('stamps source groupName onto each option so the picker can group them', () => {
    const field = target('locationId', 'location')
    const supportData = [
      {
        value: 'requester.locationId',
        inputType: 'location',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.locationId', text: 'Requester Location' }],
      },
    ]
    const result = transformCustomFieldForAction(field, supportData)
    expect(result.fieldDetailsOptions[0].groupName).toBe('requester_fields')
  })

  it('filters out source qualifications with incompatible inputType', () => {
    const field = target('subject', 'text')
    const supportData = [
      {
        value: 'requester.locationId',
        inputType: 'location', // not compatible with text
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.locationId', text: 'Location' }],
      },
    ]
    const result = transformCustomFieldForAction(field, supportData)
    const keys = result.fieldActionTypeOptions.map((o) => o.key)
    expect(keys).toEqual(['to'])
    expect(result.fieldDetailsOptions).toBeUndefined()
  })

  it('keeps text and textarea strictly separate (no cross-mapping)', () => {
    // target paramName must match source value's last segment for the
    // qualification to be considered at all — `subject` <-> `requester.subject`
    const textTarget = target('subject', 'text')
    const textareaQual = [
      {
        value: 'requester.subject',
        inputType: 'textarea',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.subject', text: 'Bio' }],
      },
    ]
    const textTargetResult = transformCustomFieldForAction(textTarget, textareaQual)
    expect(textTargetResult.fieldActionTypeOptions.map((o) => o.key)).toEqual(['to'])

    const textareaTarget = target('subject', 'textarea')
    const textQual = [
      {
        value: 'requester.subject',
        inputType: 'text',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.subject', text: 'Name' }],
      },
    ]
    const textareaTargetResult = transformCustomFieldForAction(textareaTarget, textQual)
    expect(textareaTargetResult.fieldActionTypeOptions.map((o) => o.key)).toEqual(['to'])

    // Sanity: same type still matches.
    const textToText = [
      {
        value: 'requester.subject',
        inputType: 'text',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.subject', text: 'Name' }],
      },
    ]
    const sameTypeResult = transformCustomFieldForAction(textTarget, textToText)
    expect(sameTypeResult.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
  })

  it('excludes special/advanced types (attachment, dependent, etc.) but allows richtextarea same-type mapping', () => {
    const attachmentField = target('attachmentField', 'attachment')
    const attachmentResult = transformCustomFieldForAction(attachmentField, [
      {
        value: 'requester.attachmentField',
        inputType: 'attachment',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.attachmentField', text: 'Att' }],
      },
    ])
    expect(attachmentResult.fieldActionTypeOptions.map((o) => o.key)).toEqual(['to'])

    const richField = target('description', 'richtextarea')
    const richResult = transformCustomFieldForAction(richField, [
      {
        value: 'requester.description',
        inputType: 'richtextarea',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.description', text: 'Bio' }],
      },
    ])
    expect(richResult.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
  })

  it('deduplicates source options by key when multiple qualifications expose the same field', () => {
    // Both qualifications are requester-side so neither is dropped by the
    // request-side filter — the dedup branch (seenKeys.has(optKey) → skip)
    // is the only thing preventing a 2-element result.
    const field = target('locationId', 'location')
    const supportData = [
      {
        value: 'requester.locationId',
        inputType: 'location',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.locationId', text: 'Requester Location' }],
      },
      {
        value: 'requester.locationId',
        inputType: 'location',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.locationId', text: 'Requester Location' }],
      },
    ]
    const result = transformCustomFieldForAction(field, supportData)
    expect(result.fieldDetailsOptions).toHaveLength(1)
    expect(result.fieldDetailsOptions[0].key).toBe('requester.locationId')
  })

  // Gap caught during hand-testing: a CUSTOM text field as the target has no
  // backend qualification ending with its (numeric) paramName, so the From
  // option never appeared. The editor now injects requesterSourceOptions
  // independently of supportData so the picker works for any target.
  it('uses requesterSourceOptions when supportData has no matching qualification', () => {
    const customTextTarget = {
      id: 123,
      title: 'New Text Input',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'text',
      type: 'text',
    }
    const requesterSourceOptions = [
      {
        key: 'requester.contactNo',
        text: 'Contact No',
        inputType: 'text',
        groupName: 'requester_fields',
      },
      {
        key: 'requester.locationId',
        text: 'Location',
        inputType: 'location',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(customTextTarget, [], requesterSourceOptions)
    const keys = result.fieldActionTypeOptions.map((o) => o.key)
    expect(keys).toContain('from')
    // Only the compatible text source is offered; the location source is filtered out.
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['requester.contactNo'])
    expect(result.fieldDetailsOptions[0].groupName).toBe('requester_fields')
  })

  // LUM_001 — the injected source channel carries BOTH sections. Options name
  // their own section via groupName, so the helper needs no per-section logic;
  // these lock that contract in.
  describe('LUM_001 — logged-in user sources through the From channel', () => {
    const loggedInUserSources = [
      {
        key: 'logged_in_user.contactNo',
        text: 'Contact No',
        inputType: 'text',
        groupName: 'logged_in_user_fields',
      },
      {
        key: 'logged_in_user.locationId',
        text: 'Location',
        inputType: 'location',
        groupName: 'logged_in_user_fields',
      },
    ]

    it('preserves the logged_in_user_fields group so the dropdown renders a separate section', () => {
      const field = target('locationId', 'location')
      const result = transformCustomFieldForAction(field, [], loggedInUserSources)
      const locationOpt = result.fieldDetailsOptions.find(
        (o) => o.key === 'logged_in_user.locationId'
      )
      expect(locationOpt).toBeDefined()
      expect(locationOpt.groupName).toBe('logged_in_user_fields')
    })

    // Spec: "If the field types are not compatible, the source field must not
    // appear in the selection list." The gate applies to logged-in user sources
    // exactly as it does to requester ones.
    it('type-filters logged-in user sources against the target', () => {
      const customTextTarget = {
        id: 123,
        title: 'New Text Input',
        isSystemField: false,
        paramName: 'ignored',
        inputType: 'text',
        type: 'text',
      }
      const result = transformCustomFieldForAction(customTextTarget, [], loggedInUserSources)
      // Only the text source survives; the location source is incompatible.
      expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['logged_in_user.contactNo'])
    })

    it('offers requester and logged-in user sources side by side for one target', () => {
      const field = target('locationId', 'location')
      const merged = [
        {
          key: 'requester.locationId',
          text: 'Location',
          inputType: 'location',
          groupName: 'requester_fields',
        },
        ...loggedInUserSources,
      ]
      const result = transformCustomFieldForAction(field, [], merged)
      const byGroup = result.fieldDetailsOptions.reduce((acc, o) => {
        acc[o.groupName] = (acc[o.groupName] || []).concat(o.key)
        return acc
      }, {})
      expect(byGroup.requester_fields).toEqual(['requester.locationId'])
      expect(byGroup.logged_in_user_fields).toEqual(['logged_in_user.locationId'])
    })

    // Both sections expose the same profile fields; only the prefix differs.
    // If dedupe ever keyed on paramName instead of the full key, one section
    // would swallow the other.
    it('does not let the two sections dedupe each other away', () => {
      const field = target('locationId', 'location')
      const merged = [
        {
          key: 'requester.locationId',
          text: 'Location',
          inputType: 'location',
          groupName: 'requester_fields',
        },
        {
          key: 'logged_in_user.locationId',
          text: 'Location',
          inputType: 'location',
          groupName: 'logged_in_user_fields',
        },
      ]
      const result = transformCustomFieldForAction(field, [], merged)
      expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual([
        'requester.locationId',
        'logged_in_user.locationId',
      ])
    })

    it('enables the From action type when only logged-in user sources are compatible', () => {
      const field = target('locationId', 'location')
      const result = transformCustomFieldForAction(field, [], loggedInUserSources)
      expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    })
  })

  it('merges requester sources with supportData fieldDetailsOptions and dedupes by key', () => {
    const field = target('locationId', 'location')
    const supportData = [
      {
        value: 'requester.locationId',
        inputType: 'location',
        groupName: 'requester_fields',
        fieldDetailsOptions: [{ key: 'requester.locationId', text: 'From Qual' }],
      },
    ]
    const requesterSourceOptions = [
      {
        key: 'requester.locationId',
        text: 'From Editor',
        inputType: 'location',
        groupName: 'requester_fields',
      },
      {
        key: 'requester.departmentId',
        text: 'Department',
        inputType: 'department',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(field, supportData, requesterSourceOptions)
    const keys = result.fieldDetailsOptions.map((o) => o.key)
    // Editor list wins on dedup, qualification path doesn't add a duplicate, but
    // department is filtered out (incompatible with location target).
    expect(keys).toEqual(['requester.locationId'])
    expect(result.fieldDetailsOptions[0].text).toBe('From Editor')
  })

  it('excludes requester sources with incompatible input types', () => {
    const numberTarget = target('amount', 'number')
    const requesterSourceOptions = [
      {
        key: 'requester.contactNo',
        text: 'Contact',
        inputType: 'text',
        groupName: 'requester_fields',
      },
      {
        key: 'requester.locationId',
        text: 'Loc',
        inputType: 'location',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(numberTarget, [], requesterSourceOptions)
    // No compatible source → falls back to To-only.
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toEqual(['to'])
  })

  // Gap caught during hand-testing: radio TARGETS get canonicalized to
  // 'dropdown' by transformCustomFieldForAction (via buildInputTypeForField),
  // so the requesterSourceOptions builder MUST normalize source inputTypes
  // the same way or radio→radio mapping silently fails compatibility check.
  // The form-rules-form builder runs buildInputTypeForField on each user
  // custom field — this test pins the contract on the helper side.
  it('allows radio→radio mapping at configuration time (runtime filter drops invalid IDs)', () => {
    // The editor lets users pair plain custom radio fields. The runtime
    // option-set filter (filterFromValueByTargetOptions in
    // qualification-execution.js) protects the backend from invalid IDs when
    // the source value isn't in the target's option set.
    const customRadioTarget = {
      id: 7,
      title: 'Severity',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'dropdown',
      type: 'radio',
    }
    const requesterSourceOptions = [
      {
        key: 'requester.123',
        text: 'Severity',
        inputType: 'dropdown',
        customFieldType: 'radio',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(customRadioTarget, [], requesterSourceOptions)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions[0].key).toBe('requester.123')
  })

  // URL and Currency collapse onto 'text' / 'number' and are meant to STAY interchangeable
  // with them, so they are kept out of distinguishingCustomFieldTypes on purpose.
  const acfTarget = (type, inputType) => ({
    id: 8,
    title: `${type} target`,
    isSystemField: false,
    paramName: 'ignored',
    inputType,
    type,
  })
  const source = (customFieldType, inputType) => ({
    key: `requester.${customFieldType || 'untyped'}`,
    text: `User ${customFieldType || 'field'}`,
    inputType,
    ...(customFieldType ? { customFieldType } : {}),
    groupName: 'requester_fields',
  })
  const fromKeys = (target, sources) =>
    transformCustomFieldForAction(target, [], sources).fieldActionTypeOptions.map((o) => o.key)

  it('allows url→url mapping', () => {
    const result = transformCustomFieldForAction(
      acfTarget('url', 'text'),
      [],
      [source('url', 'text')]
    )
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions[0].key).toBe('requester.url')
  })

  it('allows currency→currency mapping', () => {
    const result = transformCustomFieldForAction(
      acfTarget('currency', 'number'),
      [],
      [source('currency', 'number')]
    )
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions[0].key).toBe('requester.currency')
  })

  it('lets a plain text field fill a url target, and a url field a text target', () => {
    expect(fromKeys(acfTarget('url', 'text'), [source('text', 'text')])).toContain('from')
    expect(fromKeys(acfTarget('text', 'text'), [source('url', 'text')])).toContain('from')
  })

  it('lets a plain number field fill a currency target, and the reverse', () => {
    expect(fromKeys(acfTarget('currency', 'number'), [source('number', 'number')])).toContain(
      'from'
    )
    expect(fromKeys(acfTarget('number', 'number'), [source('currency', 'number')])).toContain(
      'from'
    )
  })

  // User-profile sources carry no customFieldType and back-fill from inputType, so they are
  // the common case for filling a URL or Currency target.
  it('accepts an untyped user source for url and currency targets', () => {
    expect(fromKeys(acfTarget('url', 'text'), [source(null, 'text')])).toContain('from')
    expect(fromKeys(acfTarget('currency', 'number'), [source(null, 'number')])).toContain('from')
  })

  // The boundary that still holds: textarea IS distinguishing, so it stays out of a url
  // target even though both collapse onto inputType 'text'.
  it('still rejects a textarea source for a url target', () => {
    expect(fromKeys(acfTarget('url', 'text'), [source('textarea', 'text')])).toEqual(['to'])
  })

  // Type families remain separate — a url target is still text-shaped, not number-shaped.
  it('still rejects a number-shaped source for a url target', () => {
    expect(fromKeys(acfTarget('url', 'text'), [source('currency', 'number')])).toEqual(['to'])
  })

  // List-family strict same-type — radio/checkbox/dropdown/multiSelectDropdown
  // all collapse to 'dropdown' or 'multiSelectDropdown' after buildInputTypeForField,
  // so the helper must use customFieldType to keep them apart.
  it('rejects a radio source for a dropdown target', () => {
    const dropdownTarget = {
      id: 1,
      title: 'Status',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'dropdown',
      type: 'dropdown',
    }
    const sources = [
      {
        key: 'requester.r1',
        text: 'User Radio',
        inputType: 'dropdown',
        customFieldType: 'radio',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(dropdownTarget, [], sources)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toEqual(['to'])
  })

  it('rejects a checkbox source for a dropdown target', () => {
    const dropdownTarget = {
      id: 1,
      title: 'Status',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'dropdown',
      type: 'dropdown',
    }
    const sources = [
      {
        key: 'requester.c1',
        text: 'User Checkbox',
        inputType: 'dropdown',
        customFieldType: 'checkbox',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(dropdownTarget, [], sources)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toEqual(['to'])
  })

  it('rejects a checkbox source for a multiSelectDropdown target', () => {
    const msdTarget = {
      id: 1,
      title: 'Tags',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'multiSelectDropdown',
      type: 'multiSelectDropdown',
    }
    const sources = [
      {
        key: 'requester.c1',
        text: 'User Checkbox',
        inputType: 'dropdown',
        customFieldType: 'checkbox',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(msdTarget, [], sources)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toEqual(['to'])
  })

  // Regression — user-reported: a system Assignee target (technicianId) must
  // pick up custom fields configured as system-reference dropdowns (e.g.
  // "Request -Technician - custom as system Dropdown") that live inside the
  // Assignee qualification's fieldDetails.
  it('matches system Assignee target against its qualification fieldDetails (custom-as-system option)', () => {
    const assigneeTarget = {
      id: 99,
      title: 'Assignee',
      isSystemField: true,
      paramName: 'technicianId',
      inputType: 'technician',
      type: 'SystemFieldRest',
    }
    const supportData = [
      {
        label: 'Assignee',
        value: 'request.technicianId',
        paramName: 'technicianId',
        inputType: 'technician',
        groupName: 'request_fields',
        fieldDetailsOptions: [
          {
            customField: true,
            displayName: 'Request -Technician - custom as system Dropdown',
            referencedField: '348',
            text: 'Request -Technician - custom as system Dropdown',
            key: '348',
          },
        ],
      },
    ]
    const result = transformCustomFieldForAction(assigneeTarget, supportData)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions.map((o) => o.key)).toContain('348')
  })

  // Regression — Technician Group equivalent of the Assignee case.
  it('matches system Technician Group target against its qualification fieldDetails', () => {
    const groupTarget = {
      id: 100,
      title: 'Technician Group',
      isSystemField: true,
      paramName: 'groupId',
      inputType: 'technicianGroup',
      type: 'SystemFieldRest',
    }
    const supportData = [
      {
        label: 'Technician Group',
        value: 'request.groupId',
        paramName: 'groupId',
        inputType: 'technicianGroup',
        groupName: 'request_fields',
        fieldDetailsOptions: [
          {
            customField: true,
            displayName: 'Request -Technician Group- custom as system Dropdown',
            referencedField: '350',
            text: 'Request -Technician Group- custom as system Dropdown',
            key: '350',
          },
        ],
      },
    ]
    const result = transformCustomFieldForAction(groupTarget, supportData)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions.map((o) => o.key)).toContain('350')
  })

  // Bug: under the Project Requester license the Technician Group target's
  // inputType is remapped to 'user_group' (so the To picker renders the User
  // Group picker), while its backend qualification source keeps 'technicianGroup'.
  // These name the SAME group entity, so From mapping must still resolve — else
  // the To/From selector collapses to To-only and becomes unclickable.
  it('matches user_group target (project-license override) against its technicianGroup qualification', () => {
    const groupTarget = {
      id: 100,
      title: 'Technician Group',
      isSystemField: true,
      paramName: 'groupId',
      inputType: 'user_group',
      type: 'SystemFieldRest',
    }
    const supportData = [
      {
        label: 'Technician Group',
        value: 'request.groupId',
        paramName: 'groupId',
        inputType: 'technicianGroup',
        groupName: 'request_fields',
        fieldDetailsOptions: [
          {
            customField: true,
            displayName: 'Request -Technician Group- custom as system Dropdown',
            referencedField: '350',
            text: 'Request -Technician Group- custom as system Dropdown',
            key: '350',
          },
        ],
      },
    ]
    const result = transformCustomFieldForAction(groupTarget, supportData)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions.map((o) => o.key)).toContain('350')
  })

  // Regression: a "custom-as-system-dropdown" qualification (custom field
  // configured as a system reference like technician) carries inputType
  // 'technician' but customFieldType 'dropdown'. It must still map to a
  // technician target — the strict list-family check applies only when both
  // sides actually collapse to 'dropdown'/'multiSelectDropdown' inputType.
  it('keeps technician→technician compatible even when source qualification has customFieldType=dropdown', () => {
    const technicianTarget = {
      id: 1,
      title: 'Technician',
      isSystemField: true,
      paramName: 'technicianId',
      inputType: 'technician',
      type: 'technician',
    }
    const supportData = [
      {
        value: 'request.technicianId',
        inputType: 'technician',
        customFieldType: 'dropdown',
        groupName: 'request_fields',
        fieldDetailsOptions: [
          {
            customField: true,
            displayName: 'Request - Technician - custom as system Dropdown',
            key: 348,
            referencedField: 348,
            text: 'Request - Technician - custom as system Dropdown',
          },
        ],
      },
    ]
    const result = transformCustomFieldForAction(technicianTarget, supportData)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions.map((o) => o.key)).toContain(348)
  })

  // User-reported: a single-select system reference target (Requester /
  // Assignee / Technician Group / Requester Group) must NOT pick up a
  // multi-select source of the same reference, and vice versa. The
  // collision is on the normalized inputType ('technician' / 'requester' /
  // 'technicianGroup' / 'user_group') — single dropdown and multi-select
  // dropdown over the same system reference both land on the SAME inputType,
  // so the only discriminator is customFieldType.
  // Feature parity with Assignee: the Requester system field supports From,
  // sourced from a compatible requester-reference field (Manager, custom user
  // field). The backend resolves the source against the requester profile.
  it('offers From for the system Requester target (requesterId) with a compatible source', () => {
    const requesterTarget = {
      id: 1,
      title: 'Requester',
      isSystemField: true,
      paramName: 'requesterId',
      inputType: 'requester',
      type: 'SystemFieldRest',
    }
    const sources = [
      {
        key: 'requester.managerId',
        text: 'Manager',
        inputType: 'requester',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(requesterTarget, [], sources)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['requester.managerId'])
  })

  // The Requester form field's paramName is 'requester' but its backend
  // qualification key is 'request.requesterId'. The requester<->requesterId
  // alias must let the backend fieldDetails (Manager + custom requester
  // references, group 'request_fields') attach to the Requester target — the
  // "Request Fields" section, exactly like Assignee's 'technicianId' match.
  it('attaches request_fields backend fieldDetails to the Requester target via the requester<->requesterId alias', () => {
    const requesterTarget = {
      id: 9,
      title: 'Requester',
      isSystemField: true,
      paramName: 'requester',
      inputType: 'requester',
      type: 'SystemFieldRest',
    }
    const supportData = [
      {
        value: 'request.requesterId',
        inputType: 'requesterEmail',
        groupName: 'request_fields',
        fieldDetailsOptions: [
          { key: '321', text: 'requester custom as system' },
          { key: 'ReferencedSystemField.7', text: 'Requester Manager' },
        ],
      },
    ]
    const result = transformCustomFieldForAction(requesterTarget, supportData)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['321', 'ReferencedSystemField.7'])
  })

  it('offers From for the legacy email-based requester system field', () => {
    const requesterEmailTarget = {
      id: 2,
      title: 'Requester',
      isSystemField: true,
      paramName: 'requester',
      inputType: 'requester',
      type: 'SystemFieldRest',
    }
    const sources = [
      {
        key: 'requester.managerId',
        text: 'Manager',
        inputType: 'requester',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(requesterEmailTarget, [], sources)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toContain('from')
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['requester.managerId'])
  })

  // User-reported: Manager (user-form system reference) is a single user
  // picker — it must appear in the From dropdown for requester-typed targets
  // (system Requester + custom-as-system Requester Dropdown), and must NOT
  // appear for multi-select targets of the same reference family.
  it('Manager source (inputType=requester) shows for a custom-as-system Requester Dropdown target', () => {
    // The system Requester field itself blocks From (circular — see the
    // 'blocks From for the system Requester target' test). A CUSTOM field
    // configured as a system Requester reference is fine: it's a separate
    // field that just happens to hold a user id.
    const customRequesterTarget = {
      id: 349,
      title: 'Request -Requester - custom as system Dropdown',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'requester',
      type: 'dropdown',
    }
    const sources = [
      {
        key: 'requester.managerId',
        text: 'Manager',
        inputType: 'requester',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(customRequesterTarget, [], sources)
    expect(result.fieldDetailsOptions.map((o) => o.key)).toContain('requester.managerId')
  })

  it('Manager source rejected by multi-select requester-reference target', () => {
    const multiRequesterTarget = {
      id: 353,
      title: 'Request -Requester - custom as system Multi-Select Dropdown',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'requester',
      type: 'multiSelectDropdown',
    }
    const sources = [
      {
        key: 'requester.managerId',
        text: 'Manager',
        inputType: 'requester',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(multiRequesterTarget, [], sources)
    expect(result.fieldActionTypeOptions.map((o) => o.key)).toEqual(['to'])
  })

  it('custom-as-system Requester Dropdown target rejects multi-select source', () => {
    const customRequesterTarget = {
      id: 349,
      title: 'Request -Requester - custom as system Dropdown',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'requester',
      type: 'dropdown',
    }
    const sources = [
      {
        key: 'requester.357',
        text: 'User -Requester - custom as system Dropdown',
        inputType: 'requester',
        customFieldType: 'dropdown',
        groupName: 'requester_fields',
      },
      {
        key: 'requester.361',
        text: 'User -Requester - custom as system Multi-Select Dropdown',
        inputType: 'requester',
        customFieldType: 'multiSelectDropdown',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(customRequesterTarget, [], sources)
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['requester.357'])
  })

  it('system single-select Assignee target rejects multi-select source', () => {
    const assigneeTarget = {
      id: 1,
      title: 'Assignee',
      isSystemField: true,
      paramName: 'technicianId',
      inputType: 'technician',
      type: 'SystemFieldRest',
    }
    const sources = [
      {
        key: 'requester.356',
        text: 'User -Technician - custom as system Dropdown',
        inputType: 'technician',
        customFieldType: 'dropdown',
        groupName: 'requester_fields',
      },
      {
        key: 'requester.360',
        text: 'User -Technician - custom as system Multi-Select Dropdown',
        inputType: 'technician',
        customFieldType: 'multiSelectDropdown',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(assigneeTarget, [], sources)
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['requester.356'])
  })

  it('custom multi-select-dropdown target with system-reference rejects single-dropdown source on same reference', () => {
    const multiTarget = {
      id: 352,
      title: 'Request -Technician - custom as system Multi-Select Dropdown',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'technician',
      type: 'multiSelectDropdown',
    }
    const sources = [
      {
        key: 'requester.356',
        text: 'User -Technician - custom as system Dropdown',
        inputType: 'technician',
        customFieldType: 'dropdown',
        groupName: 'requester_fields',
      },
      {
        key: 'requester.360',
        text: 'User -Technician - custom as system Multi-Select Dropdown',
        inputType: 'technician',
        customFieldType: 'multiSelectDropdown',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(multiTarget, [], sources)
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['requester.360'])
  })

  it('custom single-dropdown target with system-reference rejects multi-select source on same reference', () => {
    const singleTarget = {
      id: 348,
      title: 'Request -Technician - custom as system Dropdown',
      isSystemField: false,
      paramName: 'ignored',
      inputType: 'technician',
      type: 'dropdown',
    }
    const sources = [
      {
        key: 'requester.356',
        text: 'User -Technician - custom as system Dropdown',
        inputType: 'technician',
        customFieldType: 'dropdown',
        groupName: 'requester_fields',
      },
      {
        key: 'requester.360',
        text: 'User -Technician - custom as system Multi-Select Dropdown',
        inputType: 'technician',
        customFieldType: 'multiSelectDropdown',
        groupName: 'requester_fields',
      },
    ]
    const result = transformCustomFieldForAction(singleTarget, [], sources)
    expect(result.fieldDetailsOptions.map((o) => o.key)).toEqual(['requester.356'])
  })

  it('accepts matching list-family source types in the editor (dropdown→dropdown, radio→radio, checkbox→checkbox, msd→msd)', () => {
    // Editor keeps customFieldType strict so a dropdown target never lists a
    // radio source. Independent option sets between any two of these fields
    // are handled separately by the runtime filter
    // filterFromValueByTargetOptions in qualification-execution.js.
    const make = (type) => ({
      id: 1,
      title: type,
      isSystemField: false,
      paramName: 'ignored',
      inputType: type === 'multiSelectDropdown' ? 'multiSelectDropdown' : 'dropdown',
      type,
    })
    const sources = [
      {
        key: 'r.d',
        text: 'Dropdown',
        inputType: 'dropdown',
        customFieldType: 'dropdown',
        groupName: 'requester_fields',
      },
      {
        key: 'r.r',
        text: 'Radio',
        inputType: 'dropdown',
        customFieldType: 'radio',
        groupName: 'requester_fields',
      },
      {
        key: 'r.c',
        text: 'Checkbox',
        inputType: 'dropdown',
        customFieldType: 'checkbox',
        groupName: 'requester_fields',
      },
      {
        key: 'r.m',
        text: 'MSD',
        inputType: 'multiSelectDropdown',
        customFieldType: 'multiSelectDropdown',
        groupName: 'requester_fields',
      },
    ]
    expect(
      transformCustomFieldForAction(make('dropdown'), [], sources).fieldDetailsOptions.map(
        (o) => o.key
      )
    ).toEqual(['r.d'])
    expect(
      transformCustomFieldForAction(make('radio'), [], sources).fieldDetailsOptions.map(
        (o) => o.key
      )
    ).toEqual(['r.r'])
    expect(
      transformCustomFieldForAction(make('checkbox'), [], sources).fieldDetailsOptions.map(
        (o) => o.key
      )
    ).toEqual(['r.c'])
    expect(
      transformCustomFieldForAction(
        make('multiSelectDropdown'),
        [],
        sources
      ).fieldDetailsOptions.map((o) => o.key)
    ).toEqual(['r.m'])
  })
})
