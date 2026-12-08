export function transformPluginRegister(plugin) {
  return {
    id: plugin.id,
    name: plugin.name,
    identifier: plugin.pluginIdentifier,
    type: plugin.pluginType,
    description: plugin.description,
    configuration: plugin.configuration,
    canDelete: plugin.deleteableOob,
    canEdit: plugin.updatebleOob,
  }
}
export function transformPluginRegisterForServer(plugin) {
  return {
    name: plugin.name,
    pluginIdentifier: plugin.identifier,
    pluginType: plugin.type,
    description: plugin.description,
    ...('configuration' in plugin && (plugin.configuration || []).length > 0
      ? { configuration: plugin.configuration }
      : {}),
  }
}

export function transformAvailablePlugins(plugin) {
  return {
    name: plugin.name,
    identifier: plugin.identifier,
    text: `${plugin.name} - ${plugin.identifier}`,
    key: plugin.identifier,
    description: plugin.description,
  }
}
