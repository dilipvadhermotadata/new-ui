import { generateId } from '@utils/id'
export function transformAgentNetworkScan(agentNetworkScan) {
  return {
    id: agentNetworkScan.id,
    name: agentNetworkScan.name,
    fetchFromDomain: agentNetworkScan.fetchFromDomain,
    ipRangeType: agentNetworkScan.ipRangeType,
    agentType: agentNetworkScan.agentType,
    createdBy: agentNetworkScan.createdById,
    createdAt: agentNetworkScan.createdTime,
    // array to string
    excludeIpListInScan: (agentNetworkScan.excludeIpListInScan || []).join(','),
    hostResolutionType: agentNetworkScan.hostResolutionType,
    description: agentNetworkScan.description,
    credentialIds: agentNetworkScan.credentialIds,
    type: agentNetworkScan.type,
    networkType: agentNetworkScan.networkType,
    discoveryEmails: agentNetworkScan.discoveryEmails,
    pollingEmails: agentNetworkScan.pollingEmails,
    addAssetToCmdb: agentNetworkScan.addAssetToCmdb,
    canDelete: agentNetworkScan.deleteableOob,
    canEdit: agentNetworkScan.updatebleOob,
    domainControllerName: agentNetworkScan.domainControllerName,
    // ipList: agentNetworkScan.ipList || [],
    domainName: agentNetworkScan.domainName,
    ou: agentNetworkScan.ou,
    userName: agentNetworkScan.username,
    pollerId: agentNetworkScan.pollerId,
    password: agentNetworkScan.password,
    ...('ipRangeStart' in agentNetworkScan ? { ipRangeStart: agentNetworkScan.ipRangeStart } : {}),
    ...('ipRangeEnd' in agentNetworkScan
      ? {
          ipRangeEnd: agentNetworkScan.ipRangeEnd,
        }
      : {}),
    ...('ipList' in agentNetworkScan
      ? {
          ipList: agentNetworkScan.fetchFromDomain
            ? agentNetworkScan.ipList || []
            : agentNetworkScan.ipList.join(','),
        }
      : {}),
    pollerCommunication: agentNetworkScan.pollerCommunication,
    host: agentNetworkScan.host,
    credentialProfileId: agentNetworkScan.credentialProfileId,
  }
}

export function transformAgentNetworkScanForServer(agentNetworkScan) {
  return {
    name: agentNetworkScan.name,
    fetchFromDomain: agentNetworkScan.fetchFromDomain,
    agentType: agentNetworkScan.agentType,
    discoveryStatus: agentNetworkScan.discoveryStatus,
    discoveryDisabled: agentNetworkScan.discoveryDisabled,
    createdBy: agentNetworkScan.createdById,

    hostResolutionType: agentNetworkScan.hostResolutionType,

    discoveryEmails: agentNetworkScan.discoveryEmails,
    pollingEmails: agentNetworkScan.pollingEmails,
    addAssetToCmdb: agentNetworkScan.addAssetToCmdb,
    pollerId: agentNetworkScan.pollerId,
    networkType: 'ip_range_network',
    ...(agentNetworkScan.fetchFromDomain
      ? {
          domainControllerName: agentNetworkScan.domainControllerName,
          domainName: agentNetworkScan.domainName,
          ou: agentNetworkScan.ou,
          username: agentNetworkScan.userName,
          password: agentNetworkScan.password,
          ipList: agentNetworkScan.ipList || [],
          type: 'DomainNetworkRest',
        }
      : {
          type: 'IpNetworkRest',
          ipRangeType: agentNetworkScan.ipRangeType,
          ...('ipRangeStart' in agentNetworkScan
            ? { ipRangeStart: agentNetworkScan.ipRangeStart }
            : {}),
          ...('ipRangeEnd' in agentNetworkScan
            ? {
                ipRangeEnd: agentNetworkScan.ipRangeEnd,
              }
            : {}),
          ...('ipList' in agentNetworkScan
            ? {
                ipList: agentNetworkScan.ipList.split(','),
              }
            : {}),
          // string to array
          ...('excludeIpListInScan' in agentNetworkScan
            ? {
                excludeIpListInScan: (agentNetworkScan.excludeIpListInScan || '').split(','),
              }
            : {}),
          description: agentNetworkScan.description,
          credentialIds: agentNetworkScan.credentialIds,
        }),
    ...(agentNetworkScan.credentialProfileId
      ? {
          credentialProfileId: agentNetworkScan.credentialProfileId,
        }
      : {}),
    pollerCommunication: agentNetworkScan.pollerCommunication,
    host: agentNetworkScan.host,
  }
}

export function transformAvailableComputer(availableComputer) {
  return {
    guid: generateId(),
    id: availableComputer.hostName,
    hostName: availableComputer.hostName,
    dn: availableComputer.dn,
    name: availableComputer.hostName,
  }
}
