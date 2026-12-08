import Constants from '@constants'
import { getAvailableColumnsForTable } from '@modules/users/helpers/table-columns'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export const PICKER_DEFAULT_COLUMN_KEYS = [
  'name',
  'email',
  'userLogOnName',
  'departmentId',
  'locationId',
]

const PICKER_EXTRA_COLUMN_KEYS = {
  [Constants.REQUESTER]: [
    'contactNo',
    'altContactNo1',
    'altContactNo2',
    'managerId',
    'companyId',
    'vip',
    'usertechgroup',
  ],
  [Constants.TECHNICIAN]: [
    'usersupportLevel',
    'contactNo',
    'altContactNo1',
    'altContactNo2',
    'managerId',
    'companyId',
    'usertechgroup',
  ],
}

// Same custom field types the Users listing page offers as columns.
export const PICKER_CUSTOM_FIELD_TYPES = [
  'text',
  'radio',
  'dropdown',
  'dependent',
  'datetime',
  'number',
  'url',
  'currency',
]

export function isCustomFieldColumn(key) {
  return /^\d+$/.test(key)
}

export function getAvailablePickerColumns(
  type,
  customFields = [],
  { enableMsp = false, hasProjectRequesterLicense = false } = {}
) {
  const allowedKeys = [...PICKER_DEFAULT_COLUMN_KEYS, ...(PICKER_EXTRA_COLUMN_KEYS[type] || [])]
  const pickerCustomFields = customFields.filter(
    (f) => PICKER_CUSTOM_FIELD_TYPES.indexOf(f.type) >= 0
  )
  const groupLabel = hasProjectRequesterLicense
    ? __rootT('user_group')
    : type === Constants.TECHNICIAN
      ? __rootT('technician_group')
      : __rootTc('requester_group')

  return getAvailableColumnsForTable(type, pickerCustomFields, [])
    .filter((c) => isCustomFieldColumn(c.key) || allowedKeys.indexOf(c.key) >= 0)
    .filter((c) => enableMsp || c.key !== 'companyId')
    .map((c) => (c.key === 'usertechgroup' ? { ...c, name: groupLabel } : c))
}

export function resolvePickerColumns(availableColumns, preferredKeys) {
  const keys = (preferredKeys || []).length ? preferredKeys : PICKER_DEFAULT_COLUMN_KEYS
  const resolved = keys.map((key) => availableColumns.find((c) => c.key === key)).filter(Boolean)
  // A saved preference can reference a field that was later deleted; never drop name/email.
  const locked = availableColumns.filter(
    (c) => c.disabled && !resolved.find((r) => r.key === c.key)
  )
  return [...locked, ...resolved]
}
