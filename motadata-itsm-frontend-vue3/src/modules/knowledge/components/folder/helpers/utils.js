import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'

const __rootTc = getRootPluaralTranslator()
const __rootT = getRootTranslator()

export const readPermissions = () => [
  { text: __rootT('public'), key: 'public' },
  { text: __rootT('all_logged_in_users'), key: 'all_logged_user' },
  { text: __rootTc('requester', 2), key: 'requester' },
  { text: __rootTc('requester_group', 2), key: 'requester_group' },
]

export const writePermissions = () => [
  {
    text: `${__rootT('all_technician', 2)}`,
    key: 'all_technician',
  },
  { text: __rootTc('technician', 2), key: 'technician' },
  { text: __rootTc('technician_group', 2), key: 'technician_group' },
]

export const techReadPermissions = () => [
  {
    text: `${__rootT('all_technician', 2)}`,
    key: 'all_technician',
  },
  { text: __rootTc('technician', 2), key: 'technician' },
  { text: __rootTc('technician_group', 2), key: 'technician_group' },
]
