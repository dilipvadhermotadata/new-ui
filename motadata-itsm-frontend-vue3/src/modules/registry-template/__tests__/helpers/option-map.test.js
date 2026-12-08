/**
 * Test type: Unit
 * Covers: registryItemActionOptions, registryItemHeaderKeyOptions, registryItemDataTypeOptions
 */
import { describe, it, expect } from 'vitest'
import {
  registryItemActionOptions,
  registryItemHeaderKeyOptions,
  registryItemDataTypeOptions,
} from '../../helpers/option-map'

describe('registryItemActionOptions', () => {
  const options = registryItemActionOptions()

  it('returns four registry actions', () => {
    expect(options).toHaveLength(4)
  })

  it('exposes the expected key/text pairs in order', () => {
    expect(options).toEqual([
      { text: 'Write Value', key: 'write_value' },
      { text: 'Delete Value', key: 'delete_value' },
      { text: 'Add Key', key: 'add_key' },
      { text: 'Delete Key', key: 'delete_key' },
    ])
  })

  it('returns a fresh array on every call', () => {
    expect(registryItemActionOptions()).not.toBe(registryItemActionOptions())
  })
})

describe('registryItemHeaderKeyOptions', () => {
  const options = registryItemHeaderKeyOptions()

  it('returns two header key options', () => {
    expect(options).toHaveLength(2)
  })

  it('exposes HKEY_LOCAL_MACHINE and HKEY_USERS\\.Default', () => {
    expect(options).toEqual([
      { text: 'HKEY_LOCAL_MACHINE', key: 'hkey_local_machine' },
      { text: 'HKEY_USERS\\.Default', key: 'hkey_users_default' },
    ])
  })
})

describe('registryItemDataTypeOptions', () => {
  const options = registryItemDataTypeOptions()

  it('returns four supported data types (REG_BINARY and REG_MULTI_SZ are intentionally excluded)', () => {
    expect(options).toHaveLength(4)
    expect(options.map((o) => o.key)).toEqual([
      'reg_sz',
      'reg_dword',
      'reg_expand_sz',
      'reg_qword',
    ])
  })

  it('every option has both text and key', () => {
    options.forEach((opt) => {
      expect(opt).toMatchObject({
        text: expect.any(String),
        key: expect.any(String),
      })
    })
  })
})
