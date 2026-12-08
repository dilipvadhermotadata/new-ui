import { getRootPluaralTranslator } from '@utils/get-module-translator'
const __rootTc = getRootPluaralTranslator()

export const deploymentConfigurationTypeOptions = () => {
  return [
    { text: __rootTc('packages'), key: 'packages_remote_deployment' },
    {
      text: `${__rootTc('registry_configuration')}`,
      key: 'registry_remote_deployment',
    },
    {
      text: `${__rootTc('asset_configuration')}`,
      key: 'asset_configuration_deployment',
    },
  ]
}
