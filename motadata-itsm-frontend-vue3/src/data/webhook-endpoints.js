export function transformWbehookEndpointForList(data) {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    enabled: data.enabled,
    endpointUrl: data.endpointUrl,
    authKey: data.authKey,
    endpointUrlAuthQuery: data.endpointUrlAuthQuery,
    pluginIdentifier: data.pluginIdentifier,
    canDelete: data.deleteableOob,
    webhookEndPointName: data.webhookEndPointName,
    webhookAuthType: data.webhookAuthType,
    actionType: data.actionType,
  }
}

export function transformWebhookEndpointForServer(data) {
  return {
    id: data.id,
    name: data.name,
    description: data.description,
    enabled: data.enabled,
    webhookEndPointName: data.webhookEndPointName,
    pluginIdentifier: data.pluginIdentifier,
    webhookAuthType: data.webhookAuthType,
    actionType: data.actionType,
    authKey: data.authKey,
  }
}
