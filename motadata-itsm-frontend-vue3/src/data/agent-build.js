export function transformAgentBuild(agentBuild) {
  return {
    id: agentBuild.id,
    platform: agentBuild.platform,
    arch: agentBuild.arch,
    build: agentBuild.agentBuildAttachment,
    agentType: agentBuild.agentType,
    version: agentBuild.version,
    groupByKey: `${agentBuild.platform}$#$${agentBuild.arch}`,
  }
}
