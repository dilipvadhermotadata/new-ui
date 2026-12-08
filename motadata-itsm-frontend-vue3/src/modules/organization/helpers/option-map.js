// import {
//   getModuleTranslator,
//   getRootPluaralTranslator,
// } from '@utils/get-module-translator'
import { getRootPluaralTranslator, getModuleTranslator } from '@/utils/get-module-translator'

import moduleConfig from '@modules/organization/config'
const __rootTc = getRootPluaralTranslator()
const __mtc = getModuleTranslator(moduleConfig.translationKey)

export const ipRangeTypeOptions = () => [
  {
    text: __rootTc('specific_range'),
    value: 'specific_range',
    key: 'specific_range',
  },
  {
    text: __mtc('comma_separated_ips'),
    value: 'comma_separated_ips',
    key: 'comma_separated_ips',
  },
]
export const ipAddressRestrictionTypeOptions = () => [
  { text: __mtc('ipv4'), value: 'ipv4', key: 'ipv4' },
  { text: __mtc('ipv6'), value: 'ipv6', key: 'ipv6' },
]
export const restrictedUserTypeOptions = () => [
  { text: __mtc('all_users'), value: 'all_users', key: 'all_users' },
  { text: __rootTc('requester'), value: 'requester', key: 'requester' },
  { text: __rootTc('technician'), value: 'technician', key: 'technician' },
]

export const networkTroubleshootingOptions = () => [
  { text: __rootTc('ping'), key: 'ping', value: 'ping' },
  { text: __rootTc('telnet'), key: 'telnet', value: 'telnet' },
  { text: __rootTc('traceroute'), key: 'traceroute', value: 'traceroute' },
  { text: __rootTc('nslookup'), key: 'nslookup', value: 'nslookup' },
]
