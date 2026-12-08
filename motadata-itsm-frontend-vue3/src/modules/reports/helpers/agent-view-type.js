import { getRootPluaralTranslator } from '@utils/get-module-translator'
const __rootTc = getRootPluaralTranslator()

export const agentViewTypeOptions = () => {
  return [
    { text: __rootTc('agent'), key: 'agent' },
    { text: __rootTc('poller'), key: 'poller' },
  ]
}
