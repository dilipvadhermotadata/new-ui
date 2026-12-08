import { getRootTranslator } from '@utils/get-module-translator'
const __rootT = getRootTranslator()

export const databaseBackupPathOptions = () => [
  { text: 'Local', value: 'local' },
  { text: 'FTP', value: 'ftp' },
]

export const systemMonitoringTypesOptions = () => [
  { text: __rootT('dc_dr'), key: 'dc_dr' },
  { text: __rootT('serviceops'), key: 'serviceops' },
  { text: __rootT('nsq'), key: 'nsq' },
  { text: __rootT('nginx'), key: 'nginx' },
  { text: __rootT('elastic'), key: 'elastic' },
  { text: __rootT('postgresql'), key: 'postgresql' },
]
