export function transformDeclinePatch(declinePatch) {
  return {
    id: declinePatch.id,
    name: declinePatch.name,
    description: declinePatch.description,
    includeAllComuters: declinePatch.includeAllComuters,
    computerGroupIds: declinePatch.computerGroupIds,
    platform: declinePatch.platform,
    patchApplicationAndSeverityInfo: declinePatch.patchApplicationAndSeverityInfo,
  }
}

export function transformDeclinePatchForServer(declinePatch) {
  return {
    name: declinePatch.name,
    description: declinePatch.description,
    includeAllComuters: declinePatch.includeAllComuters,
    computerGroupIds: declinePatch.computerGroupIds,
    platform: declinePatch.platform,
    patchApplicationAndSeverityInfo: declinePatch.patchApplicationAndSeverityInfo,
  }
}
