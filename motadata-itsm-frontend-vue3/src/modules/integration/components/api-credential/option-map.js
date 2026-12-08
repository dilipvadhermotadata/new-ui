import { getRootPluaralTranslator } from '@utils/get-module-translator'
const __rootTc = getRootPluaralTranslator()

export const apiAuthTypeOptions = () => [
  // { text: 'No Auth', key: 'no_auth', value: 'no_auth' },
  { text: __rootTc('basic_auth'), key: 'basic_auth', value: 'basic_auth' },
  { text: __rootTc('oauth'), key: 'oauth', value: 'oauth' },
  { text: __rootTc('api_key'), key: 'api_key', value: 'api_key' },
]
