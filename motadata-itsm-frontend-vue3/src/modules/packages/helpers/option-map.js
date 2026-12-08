import { getRootPluaralTranslator } from '@/utils/get-module-translator'

const __tc = getRootPluaralTranslator()

export const packageFileTypeOptions = () => {
  return [
    { text: 'MSI/MSP', value: 'msi' },
    { text: 'EXE', value: 'exe' },
    { text: 'Script', value: 'script' },
    { text: 'Application', value: 'application' },
    { text: 'Zip', value: 'zip' },
  ]
}

export const userTypeOptions = () => {
  return [
    { text: 'Current User', key: 'current_user' },
    { text: 'System User', key: 'system_user' },
  ]
}
export const packagesLocationTypeOptions = () => {
  return [
    { text: 'Shared Directory', value: 'shared_directory' },
    { text: 'Local Directory', value: 'local_computer' },
  ]
}

export const packageOsPlatformOptions = () => {
  return [
    { text: __tc('windows'), key: 'windows' },
    { text: __tc('mac'), key: 'mac' },
    { text: __tc('linux'), key: 'unix' },
  ]
}
export const deployActionOptions = () => {
  return [
    { text: 'Install', value: 'install' },
    { text: 'Uninstall', value: 'uninstall' },
  ]
}
