export function transformCustomSsoConfig(ssoConfig) {
  return {
    id: ssoConfig.id,
    name: ssoConfig.name,
    customSsoEnabled: !ssoConfig.disabled,
    // isPrimary: ssoConfig.isDefault,
    customSsoProvider: ssoConfig.customSsoProvider,
    attributes: ssoConfig.attributes,
    spEntityId: ssoConfig.spEntityId,
    proxyConfigId: ssoConfig.proxyConfigId,
    archived: ssoConfig.removed,
    canDelete: ssoConfig.deleteableOob,
  }
}

export function transformCustomSsoConfigForServer(ssoConfig) {
  return {
    name: ssoConfig.name,
    disabled: !ssoConfig.customSsoEnabled,
    customSsoProvider: !ssoConfig.customSsoProvider ? null : ssoConfig.customSsoProvider,
    attributes: ssoConfig.attributes,
    spEntityId: ssoConfig.spEntityId,
    proxyConfigId: ssoConfig.proxyConfigId,
  }
}
