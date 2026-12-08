import { getModuleTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import moduleConfig from '@/modules/it-infrastructure/config'
import Constants from '@/constants'
const __mtc = getModuleTranslator(moduleConfig.translationKey)
const __rootTc = getRootPluaralTranslator()

export const securityTypeOptions = () => [
  { text: __mtc('none'), key: 'none', value: 'none' },
  { text: __mtc('tls'), key: 'tls', value: 'tls' },
  { text: __mtc('ssl'), key: 'ssl', value: 'ssl' },
]
export const protocolOptions = () => [
  { text: __mtc('smtp'), key: 'smtp', value: 'smtp' },
  { text: __mtc('mapi'), key: 'mapi', value: 'mapi' },
]

export const ssoProviderOption = () => [
  { text: 'Okta', key: 'okta', value: 'okta' },
  { text: 'One Login', key: 'onelogin', value: 'onelogin' },
  { text: 'Azure AD / Office 365', key: 'azure_ad', value: 'azure_ad' },
  { text: 'Key Cloak', key: 'key_cloak', value: 'key_cloak' },
  { text: 'Jump Cloud', key: 'jump_cloud', value: 'jump_cloud' },
  {
    text: 'Google Workspace',
    key: 'google_workspace',
    value: 'google_workspace',
  },
]

export function getDefaultEmailPort(protocol, securityType) {
  if (protocol === 'mapi') return 443
  if (protocol === 'imap') return securityType === 'none' ? 143 : 993
  if (protocol === 'pop3') return securityType === 'none' ? 110 : 995
  if (protocol === 'smtp') {
    if (securityType === 'ssl') return 465
    if (securityType === 'tls') return 587
    return 25
  }
  return undefined
}

export const outgoingEmailRulesConfigModuleOptions = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.ASSET,
  Constants.CMDB,
  Constants.CONTRACT,
  Constants.PURCHASE,
]
