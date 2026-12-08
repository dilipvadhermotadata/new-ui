export function transformUsbConfiguration(usbConfig) {
  return {
    id: usbConfig.id,
    name: usbConfig.name,
    description: usbConfig.description,
    usbConfigType: usbConfig.usbConfigType,
    configApplicableOn: usbConfig.configApplicableOn,
    usbConfigAction: usbConfig.usbConfigAction,
    platform: usbConfig.platform,
  }
}

export function transformUsbConfigurationForServer(usbConfig) {
  return {
    id: usbConfig.id,
    name: usbConfig.name,
    description: usbConfig.description,
    usbConfigType: usbConfig.usbConfigType,
    configApplicableOn: usbConfig.configApplicableOn,
    usbConfigAction: usbConfig.usbConfigAction,
    platform: usbConfig.platform,
  }
}
