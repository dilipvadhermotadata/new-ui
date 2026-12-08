import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

import {
  PICKER_DEFAULT_COLUMN_KEYS,
  getAvailablePickerColumns,
  resolvePickerColumns,
  isCustomFieldColumn,
} from '../user-picker-columns.js'

const keysOf = (cols) => cols.map((c) => c.key)

const customFields = [
  { id: 101, title: 'Employee Code', type: 'text', inputType: 'text' },
  { id: 102, title: 'Joining Date', type: 'datetime', inputType: 'datetime' },
  { id: 103, title: 'Notes', type: 'textarea', inputType: 'textarea' },
  { id: 104, title: 'Attachment', type: 'attachment', inputType: 'attachment' },
]

describe('user-picker-columns', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getAvailablePickerColumns — requester', () => {
    it('offers default columns plus the requester system fields from the spec', () => {
      const keys = keysOf(getAvailablePickerColumns('requester', [], { enableMsp: true }))
      expect(keys).toEqual(
        expect.arrayContaining([
          ...PICKER_DEFAULT_COLUMN_KEYS,
          'contactNo',
          'altContactNo1',
          'altContactNo2',
          'managerId',
          'companyId',
          'vip',
          'usertechgroup',
        ])
      )
    })

    it('does not offer technician-only or admin-only columns', () => {
      const keys = keysOf(getAvailablePickerColumns('requester', [], { enableMsp: true }))
      expect(keys).not.toContain('usersupportLevel')
      expect(keys).not.toContain('roles')
      expect(keys).not.toContain('timezone')
      expect(keys).not.toContain('blocked')
    })

    it('labels the group column "Requester Group" without the project license', () => {
      const group = getAvailablePickerColumns('requester', []).find(
        (c) => c.key === 'usertechgroup'
      )
      expect(group.name).toBe('requester_group')
    })
  })

  describe('getAvailablePickerColumns — technician', () => {
    it('offers default columns plus the technician system fields from the spec', () => {
      const keys = keysOf(getAvailablePickerColumns('technician', [], { enableMsp: true }))
      expect(keys).toEqual(
        expect.arrayContaining([
          ...PICKER_DEFAULT_COLUMN_KEYS,
          'usersupportLevel',
          'contactNo',
          'altContactNo1',
          'altContactNo2',
          'managerId',
          'companyId',
          'usertechgroup',
        ])
      )
    })

    it('does not offer VIP for technicians', () => {
      expect(keysOf(getAvailablePickerColumns('technician', []))).not.toContain('vip')
    })

    it('labels the group column "Technician Group" without the project license', () => {
      const group = getAvailablePickerColumns('technician', []).find(
        (c) => c.key === 'usertechgroup'
      )
      expect(group.name).toBe('technician_group')
    })
  })

  it.each(['requester', 'technician'])(
    'labels the %s group column "User Group" with the project license',
    (type) => {
      const group = getAvailablePickerColumns(type, [], { hasProjectRequesterLicense: true }).find(
        (c) => c.key === 'usertechgroup'
      )
      expect(group.name).toBe('user_group')
    }
  )

  it.each(['requester', 'technician'])('hides Company for %s when MSP is disabled', (type) => {
    expect(keysOf(getAvailablePickerColumns(type, [], { enableMsp: false }))).not.toContain(
      'companyId'
    )
  })

  it('includes only custom fields of listing-supported types', () => {
    const keys = keysOf(getAvailablePickerColumns('requester', customFields))
    expect(keys).toContain('101')
    expect(keys).toContain('102')
    expect(keys).not.toContain('103')
    expect(keys).not.toContain('104')
  })

  it('keeps name and email locked', () => {
    const cols = getAvailablePickerColumns('requester', [])
    expect(cols.find((c) => c.key === 'name').disabled).toBe(true)
    expect(cols.find((c) => c.key === 'email').disabled).toBe(true)
  })

  describe('resolvePickerColumns', () => {
    const available = getAvailablePickerColumns('requester', customFields, { enableMsp: true })

    it('falls back to the default columns when no preference is saved', () => {
      expect(keysOf(resolvePickerColumns(available, []))).toEqual(PICKER_DEFAULT_COLUMN_KEYS)
      expect(keysOf(resolvePickerColumns(available, undefined))).toEqual(PICKER_DEFAULT_COLUMN_KEYS)
    })

    it('uses the saved preference order', () => {
      const keys = keysOf(resolvePickerColumns(available, ['name', 'email', 'vip', '101']))
      expect(keys).toEqual(['name', 'email', 'vip', '101'])
    })

    it('drops saved keys that are no longer available (deleted field / MSP off)', () => {
      const keys = keysOf(resolvePickerColumns(available, ['name', 'email', '999', 'roles']))
      expect(keys).toEqual(['name', 'email'])
    })

    it('re-adds locked name/email when a saved preference omits them', () => {
      const keys = keysOf(resolvePickerColumns(available, ['contactNo']))
      expect(keys).toEqual(['name', 'email', 'contactNo'])
    })
  })

  it('isCustomFieldColumn detects numeric field-id keys only', () => {
    expect(isCustomFieldColumn('101')).toBe(true)
    expect(isCustomFieldColumn('contactNo')).toBe(false)
    expect(isCustomFieldColumn('1a')).toBe(false)
  })
})
