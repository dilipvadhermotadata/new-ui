export function transformAgentNomination(data) {
  return {
    id: data.id,
    endpointId: data.endpointId,
    nominationCategory: data.nominationCategory,
    lastSyncTime: data.lastSyncTime,
    nextScanTime: data.nextScanTime,
    repoSyncStatus: data.repoSyncStatus,
    hostName: data.hostName,
  }
}
