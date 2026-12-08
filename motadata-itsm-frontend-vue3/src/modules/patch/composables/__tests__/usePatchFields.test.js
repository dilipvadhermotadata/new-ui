import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/filters/bytes', () => ({ default: (v) => `bytes:${v}` }))
vi.mock('@/modules/patch/helpers/options-map', () => ({
  patchCategoryOptions: () => [
    { key: 'security', text: 'Security Update' },
    { key: 'critical', text: 'Critical Update' },
  ],
  patchSeverityColor: () => ({ critical: 'red', important: 'orange' }),
  patchUploadStatusOptions: () => [
    { key: 'yet_to_upload', text: 'Yet to Upload' },
    { key: 'success', text: 'Success' },
  ],
  patchApprovalStatusOptions: () => [
    { key: 'approved', text: 'Approved' },
    { key: 'not_approved', text: 'Not Approved' },
    { key: 'declined', text: 'Declined' },
  ],
  patchApprovalStatusColor: () => ({
    approved: 'var(--secondary-green)',
    not_approved: 'var(--secondary-orange)',
    declined: 'var(--secondary-red)',
  }),
}))

import { usePatchFields } from '@/modules/patch/composables/usePatchFields'
import ReadonlyCveValue from '@/components/detail-field-row/readonly-cve-value.vue'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import PatchCategoryPicker from '@/components/data-picker/patch-category-picker.vue'

function makeProps(overrides = {}) {
  return {
    resource: {},
    disabled: false,
    ...overrides,
  }
}

function makeApi(props, opts = {}) {
  return usePatchFields(props, {
    emit: vi.fn(),
    searchQuery: ref(''),
    isPinned: () => false,
    ...opts,
  })
}

describe('usePatchFields — label/color derivations', () => {
  it('maps category via the options-map lookup', () => {
    const api = makeApi(makeProps({ resource: { category: 'security' } }))
    expect(api.fieldProps('patchCategory').text).toBe('Security Update')
  })

  it('falls back to the raw category value when the lookup misses', () => {
    const api = makeApi(makeProps({ resource: { category: 'unknown_cat' } }))
    expect(api.fieldProps('patchCategory').text).toBe('unknown_cat')
  })

  it('capitalizes the severity label and resolves its color from the options map', () => {
    const api = makeApi(makeProps({ resource: { severity: 'critical' } }))
    const p = api.fieldProps('severity')
    expect(p.text).toBe('Critical')
    expect(p.color).toBe('red')
  })

  it('leaves severity color undefined when severity has no matching option', () => {
    const api = makeApi(makeProps({ resource: { severity: 'weird' } }))
    expect(api.fieldProps('severity').color).toBeUndefined()
  })

  it('maps approvalStatus to its label and color', () => {
    const api = makeApi(makeProps({ resource: { approvalStatus: 'approved' } }))
    const p = api.fieldProps('approvalStatus')
    expect(p.text).toBe('Approved')
    expect(p.color).toBe('var(--secondary-green)')
  })

  it('falls back to the raw approvalStatus value when unmapped', () => {
    const api = makeApi(makeProps({ resource: { approvalStatus: 'pending_review' } }))
    expect(api.fieldProps('approvalStatus').text).toBe('pending_review')
  })
})

// The enum values double as translation keys, so each of these renders t(value).
// The mocked t() is identity, so the expectation is the value itself.
describe('usePatchFields — enum fields translate their raw value', () => {
  const cases = [
    ['testStatus', { testStatus: 'not_tested' }, 'not_tested'],
    ['arch', { arch: 'bit_64' }, 'bit_64'],
    ['source', { source: 'patch_scanning' }, 'patch_scanning'],
    ['status', { status: 'published' }, 'published'],
    ['downloadStatus', { downloadStatus: 'success' }, 'success'],
    ['rebootBehaviour', { rebootBehaviour: 'may_be' }, 'may_be'],
  ]

  it.each(cases)('translates %s through t()', (key, resource, expected) => {
    expect(makeApi(makeProps({ resource })).fieldProps(key).text).toBe(expected)
  })

  it.each(cases.map(([key]) => key))('renders --- for an empty %s', (key) => {
    expect(makeApi(makeProps({ resource: {} })).fieldProps(key).text).toBe('---')
  })
})

function allVisibleKeys(api) {
  return [...api.pinnedFieldKeys.value, ...api.unpinnedFieldKeys.value]
}

describe('usePatchFields — Key/System section split', () => {
  const SYSTEM = ['createdDate', 'lastUpdatedDate', 'createdBy', 'lastUpdatedBy']

  it('puts only the four audit fields in System Information', () => {
    const api = makeApi(makeProps())
    expect(api.unpinnedFieldKeysBySection.value.system).toEqual(SYSTEM)
  })

  it('puts every other field in Key Information', () => {
    const { key, system } = makeApi(makeProps()).unpinnedFieldKeysBySection.value
    expect(key.length).toBeGreaterThan(0)
    SYSTEM.forEach((k) => expect(key).not.toContain(k))
    expect([...key, ...system].sort()).toEqual(
      makeApi(makeProps()).unpinnedFieldKeys.value.slice().sort()
    )
  })

  // Pinning lifts a field into the Pinned Fields card, so it must leave
  // whichever section it came from rather than showing in both.
  it('drops a pinned field out of its section', () => {
    const api = makeApi(makeProps(), { isPinned: (k) => k === 'createdBy' })
    expect(api.unpinnedFieldKeysBySection.value.system).toEqual(
      SYSTEM.filter((k) => k !== 'createdBy')
    )
    expect(api.pinnedFieldKeys.value).toContain('createdBy')
  })

  it('empties a section when the search matches nothing in it', () => {
    const api = makeApi(makeProps(), { searchQuery: ref('severity') })
    expect(api.unpinnedFieldKeysBySection.value.system).toEqual([])
    expect(api.unpinnedFieldKeysBySection.value.key).toEqual(['severity'])
  })
})

describe('usePatchFields — visible field keys (via pinned/unpinned union)', () => {
  it('shows patchType only when the resource has a patch type set', () => {
    const withoutType = makeApi(makeProps({ resource: {} }))
    expect(allVisibleKeys(withoutType)).not.toContain('patchType')
    const withType = makeApi(makeProps({ resource: { patchType: 'windows' } }))
    expect(allVisibleKeys(withType)).toContain('patchType')
  })

  it('shows uploadStatus only for manual patches, just before downloadStatus', () => {
    const system = makeApi(makeProps({ resource: { source: 'system' } }))
    expect(allVisibleKeys(system)).not.toContain('uploadStatus')
    const manual = makeApi(makeProps({ resource: { source: 'manual' } }))
    const keys = allVisibleKeys(manual)
    expect(keys).toContain('uploadStatus')
    expect(keys.indexOf('uploadStatus')).toBe(keys.indexOf('downloadStatus') - 1)
  })

  it('labels uploadStatus from its options, falling back to ---', () => {
    const uploaded = makeApi(makeProps({ resource: { source: 'manual', uploadStatus: 'success' } }))
    expect(uploaded.fieldProps('uploadStatus').text).toBe('Success')
    const unset = makeApi(makeProps({ resource: { source: 'manual' } }))
    expect(unset.fieldProps('uploadStatus').text).toBe('---')
  })

  it('shows kbId only for Windows patches, as the meta strip does', () => {
    const linux = makeApi(makeProps({ resource: { platform: 'linux', kbId: 'KB1' } }))
    expect(allVisibleKeys(linux)).not.toContain('kbId')
    const windows = makeApi(makeProps({ resource: { platform: 'windows', kbId: 'KB1' } }))
    expect(allVisibleKeys(windows)).toContain('kbId')
  })

  it('filters fields by label, case-insensitively, when searchQuery is set', () => {
    const searchQuery = ref('SEVER')
    const api = makeApi(makeProps(), { searchQuery })
    expect(allVisibleKeys(api)).toEqual(['severity'])
  })
})

describe('usePatchFields — pinning partition', () => {
  it('splits visible fields into pinned and unpinned', () => {
    const isPinned = (key) => key === 'severity' || key === 'status'
    const api = makeApi(makeProps({ resource: { platform: 'windows' } }), { isPinned })
    expect(api.pinnedFieldKeys.value).toEqual(expect.arrayContaining(['severity', 'status']))
    expect(api.unpinnedFieldKeys.value).not.toContain('severity')
    expect(api.unpinnedFieldKeys.value).toContain('kbId')
  })
})

describe('usePatchFields — handleFieldChange', () => {
  it('emits the kebab-case update:model-value event with the patch', () => {
    const emit = vi.fn()
    const api = makeApi(makeProps(), { emit })
    api.handleFieldChange({ tags: ['a', 'b'] })
    expect(emit).toHaveBeenCalledWith('update:model-value', { tags: ['a', 'b'] })
  })
})

describe('usePatchFields — representative field props', () => {
  it('wires the tags field onUpdate:modelValue through handleFieldChange', () => {
    const emit = vi.fn()
    const api = makeApi(makeProps({ resource: { tags: ['x'] } }), { emit })
    const p = api.fieldProps('tags')
    expect(p.modelValue).toEqual(['x'])
    p['onUpdate:modelValue'](['x', 'y'])
    expect(emit).toHaveBeenCalledWith('update:model-value', { tags: ['x', 'y'] })
  })

  describe('patchCategory editability', () => {
    const draft = { source: 'manual', status: 'draft', category: 'security' }

    it('is an editable picker on a manual, unpublished patch', () => {
      const emit = vi.fn()
      const api = makeApi(makeProps({ resource: draft }), { emit })
      expect(api.fieldComponent('patchCategory')).toBe(PatchCategoryPicker)
      const p = api.fieldProps('patchCategory')
      expect(p.modelValue).toBe('security')
      p['onUpdate:modelValue']('hotfix')
      expect(emit).toHaveBeenCalledWith('update:model-value', { category: 'hotfix' })
    })

    it.each([
      ['published', { ...draft, status: 'published' }, false],
      ['not manual', { ...draft, source: 'system' }, false],
      ['sidebar disabled', draft, true],
    ])('is read-only text when %s', (_, resource, disabled) => {
      const api = makeApi(makeProps({ resource, disabled }))
      expect(api.fieldComponent('patchCategory')).toBe(ReadonlyFieldValue)
      expect(api.fieldProps('patchCategory').text).toBe('Security Update')
    })
  })

  it('maps referenceUrl href and text from resource.supportUrl', () => {
    const api = makeApi(makeProps({ resource: { supportUrl: 'https://example.com/kb' } }))
    const p = api.fieldProps('referenceUrl')
    expect(p.href).toBe('https://example.com/kb')
    expect(p.text).toBe('https://example.com/kb')
  })

  it('falls back to --- for a plain readonly field like kbId when unset', () => {
    const api = makeApi(makeProps({ resource: {} }))
    expect(api.fieldProps('kbId').text).toBe('---')
  })
})

// The absolute datetime and its relative time are two props now, not one
// pre-joined string — ReadonlyFieldValue composes them.
describe('usePatchFields — audit dates', () => {
  it.each([
    ['createdDate', 'createdAt'],
    ['lastUpdatedDate', 'updatedAt'],
  ])('%s splits the datetime and the relative time', (key, field) => {
    const api = makeApi(makeProps({ resource: { [field]: 1700000000000 } }))
    expect(api.fieldProps(key)).toEqual({
      text: 'dt:1700000000000',
      subText: 'ta:1700000000000',
    })
  })

  it.each([['createdDate'], ['lastUpdatedDate']])(
    '%s falls back to --- with no relative time when the timestamp is missing',
    (key) => {
      const api = makeApi(makeProps({ resource: {} }))
      expect(api.fieldProps(key)).toEqual({ text: '---', subText: undefined })
    }
  )
})

describe('usePatchFields — resolved CVEs', () => {
  it('renders the raw comma-separated string through the CVE value component', () => {
    const api = makeApi(makeProps({ resource: { resolvedCves: 'CVE-1,CVE-2' } }))
    expect(api.fieldComponent('resolvedCves')).toBe(ReadonlyCveValue)
    expect(api.fieldProps('resolvedCves')).toEqual({
      value: 'CVE-1,CVE-2',
      label: 'resolved_cves',
    })
  })

  it('is listed as a Key Information field, not a System one', () => {
    const api = makeApi(makeProps())
    expect(api.unpinnedFieldKeysBySection.value.key).toContain('resolvedCves')
    expect(api.unpinnedFieldKeysBySection.value.system).not.toContain('resolvedCves')
  })

  it('stays visible when the patch resolves no CVEs, so the field reads ---', () => {
    const api = makeApi(makeProps({ resource: {} }))
    expect(api.unpinnedFieldKeys.value).toContain('resolvedCves')
    expect(api.fieldProps('resolvedCves').value).toBeUndefined()
  })

  it('is reachable by the panel search', () => {
    const api = makeApi(makeProps(), { searchQuery: ref('resolved') })
    expect(api.unpinnedFieldKeys.value).toEqual(['resolvedCves'])
  })
})

// FlotoUserDrawer renders a placeholder avatar for a user that does not exist,
// so every user field has to hand it a dash to fall back to.
describe('usePatchFields — user fields', () => {
  it.each([['approvedBy'], ['createdBy'], ['lastUpdatedBy']])(
    '%s gives the user drawer a --- fallback',
    (key) => {
      const api = makeApi(makeProps({ resource: {} }))
      expect(api.fieldComponent(key)).toBe('FlotoUserDrawer')
      expect(api.fieldProps(key).defaultText).toBe('---')
    }
  )

  it('leaves approvedBy unset when the patch has no approver', () => {
    expect(makeApi(makeProps({ resource: {} })).fieldProps('approvedBy').userId).toBeUndefined()
  })

  it('passes the approver id through when there is one', () => {
    const api = makeApi(makeProps({ resource: { approvedBy: 42 } }))
    expect(api.fieldProps('approvedBy').userId).toBe(42)
  })
})
