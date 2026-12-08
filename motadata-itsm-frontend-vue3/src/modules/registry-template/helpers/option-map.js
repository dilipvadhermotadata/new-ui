export const registryItemActionOptions = () => [
  { text: 'Write Value', key: 'write_value' },
  { text: 'Delete Value', key: 'delete_value' },
  { text: 'Add Key', key: 'add_key' },
  { text: 'Delete Key', key: 'delete_key' },
]

export const registryItemHeaderKeyOptions = () => [
  { text: 'HKEY_LOCAL_MACHINE', key: 'hkey_local_machine' },
  { text: 'HKEY_USERS\\.Default', key: 'hkey_users_default' },
]

export const registryItemDataTypeOptions = () => [
  { text: 'REG_SZ', key: 'reg_sz' },
  // { text: 'REG_BINARY', key: 'reg_binary' },
  { text: 'REG_DWORD', key: 'reg_dword' },
  { text: 'REG_EXPAND_SZ', key: 'reg_expand_sz' },
  // { text: 'REG_MULTI_SZ', key: 'reg_multi_sz' },
  { text: 'REG_QWORD', key: 'reg_qword' },
]
