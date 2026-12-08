import { getRootPluaralTranslator } from '@/utils/get-module-translator'
const __rootTc = getRootPluaralTranslator()

export const agentPlatformMap = () => [
  {
    title: __rootTc('count'),
    type: 'count',
    totalParamName: 'totalCount',
    successParamName: 'successCount',
    failParamName: 'failedCount',
  },
  {
    title: `${__rootTc('windows_count')}`,
    type: 'windows',
    successParamName: 'windowsSuccessCount',
    failParamName: 'windowsFailedCount',
  },
  {
    title: `${__rootTc('mac_count')}`,
    type: 'mac',
    successParamName: 'macSuccessCount',
    failParamName: 'macFailedCount',
  },
  {
    title: `${__rootTc('unix_count')}`,
    type: 'unix',
    successParamName: 'unixSuccessCount',
    failParamName: 'unixFailedCount',
  },
]
