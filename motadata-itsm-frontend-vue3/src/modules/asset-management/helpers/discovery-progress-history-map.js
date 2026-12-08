import { getRootPluaralTranslator } from '@utils/get-module-translator'
const __rootTc = getRootPluaralTranslator()

export const discoveryProgressHistoryMap = (item, assetCiTitle) => [
  {
    title: `${__rootTc('total_title', { title: assetCiTitle })}`,
    type: 'assetsCount',
    totalParamName: item.totalAssets,
    successParamName: item.discoveredAssets,
    failParamName: item.notDiscoveredAssets,
    isQualified: true,
  },
  {
    title: `${__rootTc('pingable_title', { title: assetCiTitle })}`,
    type: 'pingableAssetsCount',
    successParamName: item.pingableAssets,
    failParamName: item.notPingableAssets,
    isQualified: ['domain_network', 'ip_range_network'].indexOf(item.networkScanType) >= 0,
  },
  // {
  //   title: `${__rootTc('discovered')} ${__rootTc('windows')} ${__rootTc(
  //     'asset',
  //     2
  //   )}`,
  //   type: 'windowsAssetsCount',
  //   totalParamName: item.windowsAssets,
  //   isQualified: item.networkScanType !== 'cloud_network',
  // },
  // {
  //   title: `${__rootTc('discovered')} ${__rootTc('linux')} ${__rootTc(
  //     'asset',
  //     2
  //   )}`,
  //   type: 'linuxAssetsCount',
  //   totalParamName: item.linuxAssets,
  //   isQualified:
  //     ['sccm_network', 'cloud_network'].indexOf(item.networkScanType) === -1,
  // },
  // {
  //   title: `${__rootTc('discovered')} ${__rootTc('snmp')} ${__rootTc(
  //     'asset',
  //     2
  //   )}`,
  //   type: 'snmpAssetsCount',
  //   totalParamName: item.snmpAssets,
  //   isQualified:
  //     ['sccm_network', 'cloud_network'].indexOf(item.networkScanType) === -1,
  // },
  // {
  //   title: `${__rootTc('discovered_vm_host')}`,
  //   type: 'vmwareAssetsCount',
  //   totalParamName: item.vmwareAssets,
  //   isQualified:
  //     ['sccm_network', 'cloud_network'].indexOf(item.networkScanType) === -1,
  // },
  // {
  //   title: `${__rootTc('aws_database')} ${__rootTc('asset', 2)}`,
  //   type: 'awsDatabaseAssetsCount',
  //   totalParamName: item.awsDatabaseAssets,
  //   isQualified:
  //     item.networkScanType === 'cloud_network' && item.cloudType === 'aws',
  // },
  // {
  //   title: `${__rootTc('aws_ec2')} ${__rootTc('asset', 2)}`,
  //   type: 'awsEc2AssetsCount',
  //   totalParamName: item.awsEc2Assets,
  //   isQualified:
  //     item.networkScanType === 'cloud_network' && item.cloudType === 'aws',
  // },
  // {
  //   title: `${__rootTc('aws_s3')} ${__rootTc('asset', 2)}`,
  //   type: 'awsS3AssetsCount',
  //   totalParamName: item.awsS3Assets,
  //   isQualified:
  //     item.networkScanType === 'cloud_network' && item.cloudType === 'aws',
  // },
  // {
  //   title: `${__rootTc('azure_database')} ${__rootTc('asset', 2)}`,
  //   type: 'azureDatabaseAssetsCount',
  //   totalParamName: item.azureDatabaseAssets,
  //   isQualified:
  //     item.networkScanType === 'cloud_network' && item.cloudType === 'azure',
  // },
  // {
  //   title: `${__rootTc('azure_storage')} ${__rootTc('asset', 2)}`,
  //   type: 'azureStorageAssetsCount',
  //   totalParamName: item.azureStorageAssets,
  //   isQualified:
  //     item.networkScanType === 'cloud_network' && item.cloudType === 'azure',
  // },
  // {
  //   title: `${__rootTc('azure_vm')} ${__rootTc('asset', 2)}`,
  //   type: 'azureVmAssetsCount',
  //   totalParamName: item.azureVmAssets,
  //   isQualified:
  //     item.networkScanType === 'cloud_network' && item.cloudType === 'azure',
  // },
]
