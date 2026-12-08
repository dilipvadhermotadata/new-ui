import { getEncryptedPassword, getDecryptedPassword } from '@utils/password'

export const credentialTypeRestMap = {
  no_auth: undefined,
  basic_auth: 'ApiBasicCredentialRest',
  oauth: 'ApiOauthCredentialRest',
  api_key: 'ApiKeyCredentialRest',
}

export function transformApiCredential(credentials) {
  return {
    id: credentials.id,
    name: credentials.name,
    apiAuthType: credentials.apiAuthType,
    description: credentials.description,
    canDelete: credentials.deleteableOob,
    canEdit: credentials.updatebleOob,
    proxyConfigId: credentials.proxyConfigId,
    ...(credentials.apiAuthType === 'basic_auth' ? transformBasicAuth(credentials) : {}),
    ...(credentials.apiAuthType === 'oauth' ? transformOauth(credentials) : {}),
    ...(credentials.apiAuthType === 'api_key' ? transformApiKey(credentials) : {}),
  }
}

export function transformBasicAuth(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
  }
}

export function transformBasicAuthForServer(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
    type: credentialTypeRestMap.basic_auth,
  }
}

export function transformOauth(credentials) {
  return {
    clientId: credentials.clientId ? getDecryptedPassword(credentials.clientId) : undefined,
    clientSecret: credentials.clientSecret
      ? getDecryptedPassword(credentials.clientSecret)
      : undefined,
    authUrl: credentials.authUrl,
    tokenUrl: credentials.tokenUrl,
    scope: credentials.scope,
  }
}
export function transformOauthForServer(credentials) {
  return {
    clientId: credentials.clientId ? getEncryptedPassword(credentials.clientId) : undefined,
    clientSecret: credentials.clientSecret
      ? getEncryptedPassword(credentials.clientSecret)
      : undefined,
    authUrl: credentials.authUrl,
    tokenUrl: credentials.tokenUrl,
    scope: credentials.scope,
    code: credentials.code,
    type: credentialTypeRestMap.oauth,
  }
}

export function transformApiKey(credentials) {
  return {
    apiKeyValueMap: credentials.apiKeyValueMap,
  }
}
export function transformApiKeyForServer(credentials) {
  return {
    apiKeyValueMap: credentials.apiKeyValueMap,
    type: credentialTypeRestMap.api_key,
  }
}

export function transformApiCredentialForServer(credentials) {
  return {
    name: credentials.name,
    apiAuthType: credentials.apiAuthType,
    description: credentials.description,
    proxyConfigId: credentials.proxyConfigId,
    //  ipAddress: credentials.ipAddress,
    ...(credentials.apiAuthType === 'basic_auth' ? transformBasicAuthForServer(credentials) : {}),
    ...(credentials.apiAuthType === 'oauth' ? transformOauthForServer(credentials) : {}),
    ...(credentials.apiAuthType === 'api_key' ? transformApiKeyForServer(credentials) : {}),
  }
}
