import { getRootPluaralTranslator } from '@utils/get-module-translator'
const __rootTc = getRootPluaralTranslator()

export const agentTypeOptions = () => {
  return [
    { text: __rootTc('discovery_agent'), key: 'discovery_agent' },
    {
      text: __rootTc('mobile_agent'),
      key: 'mobile_agent',
    },
    {
      text: __rootTc('end_point_scope_agent'),
      key: 'end_point_scope_agent',
    },
  ]
}
