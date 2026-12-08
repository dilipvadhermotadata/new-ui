export function transformSuseRepository(data) {
  return {
    id: data.id,
    name: data.name,
    url: data.url,
    description: data.description,
    distroTarget: data.distroTarget,
  }
}

export function transformSuseToken(data) {
  return {
    id: data.id,
    osVariant: data.osVariant,
    name: data.name,
    endDate: data.endDate,
    lastRepoSyncTime: data.lastRepoSyncTime,
  }
}

export function transformSuseTokenServer(data) {
  return {
    id: data.id,
    token: data.token,
  }
}
