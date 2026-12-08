export function transformApiIntegration(integration) {
  return {
    id: integration.id,
    name: integration.name,
    description: integration.description,
    apiKey: integration.apiKey,
    enabled: !integration.disabled,
    userId: integration.userId,
  }
}

export function transformApiIntegrationForServer(integration) {
  return {
    name: integration.name,
    description: integration.description,
    apiKey: integration.apiKey,
    disabled: !integration.enabled,
    userId: integration.userId,
  }
}
