// Lazy per-icon loaders — same name -> path mapping as ./icons.js, but each icon
// is its own on-demand chunk. Used by custom-icon.vue so a component that renders
// a single icon by name doesn't pull all ~157 asset SVGs (~269KB) into the
// eager graph. Keep in sync with ./icons.js.
import { defineAsyncComponent } from 'vue'

export const iconLoaders = {
  hardwareAsset: () => import('@assets/icons/custom/asset-module/hardware-asset.svg?component'),
  softwareType: () => import('@assets/icons/custom/asset-module/software-type.svg?component'),
  nonItAsset: () => import('@assets/icons/custom/asset-module/non-it-asset.svg?component'),
  assetType: () => import('@assets/icons/custom/asset-module/asset-type.svg?component'),
  product: () => import('@assets/icons/custom/asset-module/product.svg?component'),
  assetGroup: () => import('@assets/icons/custom/asset-module/asset-group.svg?component'),
  softwareAsset: () => import('@assets/icons/custom/asset-module/software-asset.svg?component'),
  moveToStage: () => import('@assets/icons/custom/asset-module/move-to-stage.svg?component'),
  hardwareIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/hardware.svg?component'),
  monitorIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/monitor.svg?component'),
  projectorIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/projector.svg?component'),
  scannerIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/scanner.svg?component'),
  storageIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/storage.svg?component'),
  diskIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/disk.svg?component'),
  datacenterIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/datacenter.svg?component'),
  rackIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/rack.svg?component'),
  upsIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/ups.svg?component'),
  mobiledeviceIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/mobiledevice.svg?component'),
  mobileIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/mobile.svg?component'),
  androidmobileIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/mobile.svg?component'),
  iosmobileIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/mobile.svg?component'),
  tabletIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/tablet.svg?component'),
  androidtabletIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/tablet.svg?component'),
  iostabletIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/tablet.svg?component'),
  snmpdevicesIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/snmpdevices.svg?component'),
  printerIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/printer.svg?component'),
  routerIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/router.svg?component'),
  switchIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/switch.svg?component'),
  accesspointIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/accesspoint.svg?component'),
  firewallIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/firewall.svg?component'),
  wirelessIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/wireless.svg?component'),
  loadbalancerIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/loadbalancer.svg?component'),
  otherdevicesIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/otherdevices.svg?component'),
  computerIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/computer.svg?component'),
  windowsdesktopIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/windowsdesktop.svg?component'),
  windowslaptopIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/windowslaptop.svg?component'),
  linuxdesktopIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/linuxdesktop.svg?component'),
  linuxlaptopIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/linuxlaptop.svg?component'),
  macdesktopIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/macdesktop.svg?component'),
  maclaptopIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/maclaptop.svg?component'),
  serverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/server.svg?component'),
  unixserverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/unixserver.svg?component'),
  aixserverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/aixserver.svg?component'),
  vmwareserverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/vmwareserver.svg?component'),
  hypervserverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/hypervserver.svg?component'),
  solarisserverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/solarisserver.svg?component'),
  windowsserverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/windowsserver.svg?component'),
  softwareIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/software.svg?component'),
  osIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/os.svg?component'),
  linuxIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/linux.svg?component'),
  macosIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/macos.svg?component'),
  microsoftIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/microsoft.svg?component'),
  webserverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/webserver.svg?component'),
  apacheIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/apache.svg?component'),
  iisIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/iis.svg?component'),
  applicationIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/application.svg?component'),
  databaseIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/database.svg?component'),
  mysqlIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/mysql.svg?component'),
  sqlserverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/sqlserver.svg?component'),
  nonitassetsIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/nonitassets.svg?component'),
  stationaryIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/stationary.svg?component'),
  documentIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/document.svg?component'),
  furnitureIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/furniture.svg?component'),
  airconditionerIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/airconditioner.svg?component'),
  trashIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/trash.svg?component'),
  consumableIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/consumable.svg?component'),
  consumableassetsIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/consumableassets.svg?component'),
  otherIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/other.svg?component'),
  cloudIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/cloud.svg?component'),
  awsIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/aws.svg?component'),
  azureIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/azure.svg?component'),
  ec2Icon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/amazonec2.svg?component'),
  s3Icon: () => import('@assets/icons/custom/asset-module/asset-type-icons/amazons3.svg?component'),
  rdsIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/amazonrds.svg?component'),
  awswindowsIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/windows.svg?component'),
  awslinuxIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/azurelinux.svg?component'),
  vmIcon: () => import('@assets/icons/custom/asset-module/asset-type-icons/azurevm.svg?component'),
  azurewindowsIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/windows.svg?component'),
  azurelinuxIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/azurelinux.svg?component'),
  azurestorageIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/azurestorage.svg?component'),
  azuredatabaseIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/azuresqldatabase.svg?component'),
  mobileapplicationIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/mobileapplication.svg?component'),
  windowsIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/windows.svg?component'),
  publiccloudIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/publicCloud.svg?component'),
  privatecloudIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/privateCloud.svg?component'),
  nutanixcloudIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/nutanixCloud.svg?component'),
  nutanixprismIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/nutanixPrism.svg?component'),
  nutanixclusterIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/nutanixCluster.svg?component'),
  nutanixhostIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/nutanixHost.svg?component'),
  nutanixvmIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/nutanixVm.svg?component'),
  nutanixstoragepoolIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/nutanixStoragePool.svg?component'),
  nutanixstoragecontainerIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/nutanixStorageContainer.svg?component'),
  autoPatchDeployIcon: () =>
    import('@assets/icons/custom/patch-module/auto-patch-deploy.svg?component'),
  autoPatchTestIcon: () =>
    import('@assets/icons/custom/patch-module/auto-patch-test.svg?component'),
  patchDeploymentIcon: () =>
    import('@assets/icons/custom/patch-module/patch-deployment.svg?component'),
  packageDeploymentIcon: () =>
    import('@assets/icons/custom/patch-module/package-deployment.svg?component'),
  registryDeploymentIcon: () =>
    import('@assets/icons/custom/patch-module/registry-deployment.svg?component'),
  kbNumberIcon: () => import('@assets/icons/custom/patch-module/kb-number.svg?component'),
  patchCategoryIcon: () => import('@assets/icons/custom/patch-module/patch-category.svg?component'),
  severityIcon: () => import('@assets/icons/custom/patch-module/severity.svg?component'),
  approvalStatusIcon: () =>
    import('@assets/icons/custom/patch-module/approval-status.svg?component'),
  testStatusIcon: () => import('@assets/icons/custom/patch-module/test-status.svg?component'),
  bulletinIdIcon: () => import('@assets/icons/custom/patch-module/bulletin-id.svg?component'),
  systemHealthIcon: () => import('@assets/icons/custom/patch-module/system-health.svg?component'),
  remoteOfficeIcon: () => import('@assets/icons/custom/patch-module/remote-office.svg?component'),
  versionIcon: () => import('@assets/icons/custom/patch-module/version.svg?component'),
  servicePackIcon: () => import('@assets/icons/custom/patch-module/service-pack.svg?component'),
  architectureIcon: () => import('@assets/icons/custom/patch-module/architecture.svg?component'),
  resourceUrlIcon: () => import('@assets/icons/custom/patch-module/resource-url.svg?component'),
  configurationTypeIcon: () =>
    import('@assets/icons/custom/patch-module/configuration-type.svg?component'),
  taskTypeIcon: () => import('@assets/icons/custom/patch-module/task-type.svg?component'),
  deploymentPolicyIcon: () =>
    import('@assets/icons/custom/patch-module/deployment-policy.svg?component'),
  vector: () => import('@assets/icons/custom/general/vector.svg?component'),
  downArrow: () => import('@assets/icons/custom/general/downArrow.svg?component'),
  priority: () => import('@assets/icons/custom/general/priority.svg?component'),
  baseciIcon: () => import('@assets/icons/custom/asset-module/ci-type-icons/baseci.svg?component'),
  desktopsIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/desktops.svg?component'),
  laptopsIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/laptops.svg?component'),
  apachewebserverIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/apache.svg?component'),
  infrastructureIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/Infrastructure.svg?component'),
  macIcon: () => import('@assets/icons/custom/asset-module/ci-type-icons/mac.svg?component'),
  networkdevicesIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/networkdevices.svg?component'),
  ipaddressIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/ipaddress.svg?component'),
  accesspointsIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/accesspoints.svg?component'),
  storagedevicesIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/storagedevices.svg?component'),
  diskarrayIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/diskarray.svg?component'),
  printersIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/printer.svg?component'),
  mobiledevicesIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/mobiledevices.svg?component'),
  chassisIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/chassis.svg?component'),
  datacentresIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/datacenter.svg?component'),
  serverroomsIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/serverrooms.svg?component'),
  remotesitesIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/remotesites.svg?component'),
  servicesIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/services.svg?component'),
  applicationserviceIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/application.svg?component'),
  storageareanetworksanIcon: () =>
    import('@assets//icons/custom/asset-module/ci-type-icons/storageareanetwork(san).svg?component'),
  viosserverIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/viosserver.svg?component'),
  businessserviceIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/businessservice.svg?component'),
  businessapplicationsIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/businessservice.svg?component'),
  technicalserviceIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/application.svg?component'),
  infrastructureserviceIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/Infrastructure.svg?component'),
  virtualizationIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/virtualization.svg?component'),
  virtualmachinesIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/vm.svg?component'),
  hypervisorsIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/hyper-vserver.svg?component'),
  hyperVserverIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/hyper-vserver.svg?component'),
  vmwarevcenterIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/vmwarevcenter.svg?component'),
  vmwareesxiIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/vmwareesxi.svg?component'),
  cloudservicesIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/cloudservices.svg?component'),
  gcpIcon: () => import('@assets/icons/custom/asset-module/ci-type-icons/gcp.svg?component'),
  publiccloudservicesIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/publicCloud.svg?component'),
  privatecloudservicesIcon: () =>
    import('@assets/icons/custom/asset-module/asset-type-icons/privateCloud.svg?component'),
  iiswebserverIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/iiswebserver.svg?component'),
  nginxwebserverIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/nginxwebserver.svg?component'),
  tomcatserverIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/tomcatserver.svg?component'),
  oracleIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/oracleserver.svg?component'),
  postgresqlIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/postgres.svg?component'),
  applicationserverIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/applicationserver.svg?component'),
  chromebooklaptopIcon: () =>
    import('@assets/icons/custom/asset-module/ci-type-icons/chromebook-laptop.svg?component'),
}

// TFS-42935 L5: module-scoped so every <CustomIcon> of the same name shares one async component.
const asyncIconCache = new Map()
export function getAsyncIcon(name) {
  const loader = iconLoaders[name]
  if (!loader) return null
  if (!asyncIconCache.has(name)) asyncIconCache.set(name, defineAsyncComponent(loader))
  return asyncIconCache.get(name)
}
