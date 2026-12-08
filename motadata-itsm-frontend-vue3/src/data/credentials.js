import { getModuleTranslator } from '@utils/get-module-translator'
import moduleConfig from '@/modules/asset-management/config'
import { getEncryptedPassword, getDecryptedPassword } from '@/utils/password'
import { transformOauth, transformOauthForServer } from './api-credential'

const __mtc = getModuleTranslator(moduleConfig.translationKey)

export const credentialTypeRestMap = {
  wmi: 'WmiCredentialRest',
  ssh: 'SshCredentialRest',
  snmp: 'SnmpCredentialRest',
  snmp_v3: 'SnmpCredentialRest',
  vmware: 'VmWareCredentialRest',
  aws: 'AwsCredentialRest',
  azure: 'AzureCredentialRest',
  nutanix: 'NutanixCredentialRest',
}

export function transformCredentials(credentials) {
  return {
    id: credentials.id,
    name: credentials.name,
    discovered: credentials.discovered,
    text: `${credentials.name} (${__mtc(credentials.discoveryType)})`,
    discoveryType: credentials.discoveryType,
    description: credentials.description,
    // ipAddress: credentials.ipAddress,
    canDelete: credentials.deleteableOob,
    canEdit: credentials.updatebleOob,
    ...(credentials.discoveryType === 'wmi' ? transformWmi(credentials) : {}),
    ...(credentials.discoveryType === 'ssh' ? transformSsh(credentials) : {}),
    ...(credentials.discoveryType === 'snmp' ? transformSnmp(credentials) : {}),
    ...(credentials.discoveryType === 'snmp_v3' ? transformSnmpV3(credentials) : {}),
    ...(credentials.discoveryType === 'vmware' ? transformVmWare(credentials) : {}),
    ...(credentials.discoveryType === 'aws' ? transformAws(credentials) : {}),
    ...(credentials.discoveryType === 'azure' ? transformAzure(credentials) : {}),
    ...(credentials.discoveryType === 'nutanix' ? transformNutanix(credentials) : {}),
    ...(credentials.discoveryType === 'oauth'
      ? {
          ...transformOauth(credentials),
          proxyConfigId: credentials.proxyConfigId,
        }
      : {}),
  }
}

export function transformWmi(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
  }
}

export function transformWmiForServer(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
    type: credentialTypeRestMap.wmi,
  }
}
export function transformNutanix(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
  }
}

export function transformNutanixForServer(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
    type: credentialTypeRestMap.nutanix,
  }
}
export function transformSsh(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
    port: credentials.port,
    authType: credentials.authType,
    sshKey: credentials.sshKey ? getDecryptedPassword(credentials.sshKey) : undefined,
    sshPassphrase: credentials.sshPassphrase,
  }
}
export function transformSshForServer(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
    port: credentials.port,
    authType: credentials.authType,
    sshKey: credentials.sshKey ? getEncryptedPassword(credentials.sshKey) : undefined,
    sshPassphrase: credentials.sshPassphrase,
    type: credentialTypeRestMap.ssh,
  }
}

export function transformSnmp(credentials) {
  return {
    communityString: credentials.communityString,
    port: credentials.port,
  }
}
export function transformSnmpForServer(credentials) {
  return {
    communityString: credentials.communityString,
    port: credentials.port,
    type: credentialTypeRestMap.snmp,
  }
}
export function transformSnmpV3(credentials) {
  return {
    securityLevel: credentials.securityLevel,
    authenticationProtocol: credentials.authenticationProtocol,
    userName: credentials.userName,
    privacyPassphrase: credentials.privacyPassphrase,
    authPassphrase: credentials.authPassphrase,
    port: credentials.port,
  }
}
export function transformSnmpV3ForServer(credentials) {
  return {
    securityLevel: credentials.securityLevel,
    authenticationProtocol: credentials.authenticationProtocol,
    userName: credentials.userName,
    privacyPassphrase: credentials.privacyPassphrase,
    authPassphrase: credentials.authPassphrase,
    port: credentials.port,
    type: credentialTypeRestMap.snmp_v3,
  }
}

export function transformVmWare(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
    port: credentials.port,
    timeout: credentials.timeout,
  }
}

export function transformVmWareForServer(credentials) {
  return {
    userName: credentials.userName,
    password: credentials.password,
    port: credentials.port,
    timeout: credentials.timeout,
    type: credentialTypeRestMap.vmware,
  }
}

export function transformAws(credentials) {
  return {
    accessKeyID: credentials.accessKeyID
      ? getDecryptedPassword(credentials.accessKeyID)
      : undefined,
    secretKeyID: credentials.secretKeyID
      ? getDecryptedPassword(credentials.secretKeyID)
      : undefined,
    regions: credentials.regions,
  }
}
export function transformAwsForServer(credentials) {
  return {
    accessKeyID: credentials.accessKeyID
      ? getEncryptedPassword(credentials.accessKeyID)
      : undefined,
    secretKeyID: credentials.secretKeyID
      ? getEncryptedPassword(credentials.secretKeyID)
      : undefined,
    regions: credentials.regions,
    type: credentialTypeRestMap.aws,
  }
}

export function transformAzure(credentials) {
  return {
    subscriptionId: credentials.subscriptionId
      ? getDecryptedPassword(credentials.subscriptionId)
      : undefined,
    clientId: credentials.clientId ? getDecryptedPassword(credentials.clientId) : undefined,
    clientSecret: credentials.clientSecret
      ? getDecryptedPassword(credentials.clientSecret)
      : undefined,
    tenantId: credentials.tenantId ? getDecryptedPassword(credentials.tenantId) : undefined,
    regions: credentials.regions,
  }
}

export function transformAzureForServer(credentials) {
  return {
    subscriptionId: credentials.subscriptionId
      ? getEncryptedPassword(credentials.subscriptionId)
      : undefined,
    clientId: credentials.clientId ? getEncryptedPassword(credentials.clientId) : undefined,
    clientSecret: credentials.clientSecret
      ? getEncryptedPassword(credentials.clientSecret)
      : undefined,
    tenantId: credentials.tenantId ? getEncryptedPassword(credentials.tenantId) : undefined,
    regions: credentials.regions,
    type: credentialTypeRestMap.azure,
  }
}

export function transformCredentialsForServer(credentials) {
  return {
    name: credentials.name,
    discoveryType: credentials.discoveryType,
    description: credentials.description,
    //  ipAddress: credentials.ipAddress,
    ...(credentials.discoveryType === 'wmi' ? transformWmiForServer(credentials) : {}),
    ...(credentials.discoveryType === 'ssh' ? transformSshForServer(credentials) : {}),
    ...(credentials.discoveryType === 'snmp' ? transformSnmpForServer(credentials) : {}),
    ...(credentials.discoveryType === 'snmp_v3' ? transformSnmpV3ForServer(credentials) : {}),
    ...(credentials.discoveryType === 'vmware' ? transformVmWareForServer(credentials) : {}),
    ...(credentials.discoveryType === 'aws' ? transformAwsForServer(credentials) : {}),
    ...(credentials.discoveryType === 'azure' ? transformAzureForServer(credentials) : {}),
    ...(credentials.discoveryType === 'nutanix' ? transformNutanixForServer(credentials) : {}),
    ...(credentials.discoveryType === 'oauth'
      ? {
          ...transformOauthForServer(credentials),
          proxyConfigId: credentials.proxyConfigId,
          type: 'ChromeOsCredentialRest',
        }
      : {}),
  }
}
