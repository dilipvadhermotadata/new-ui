import { generateId } from '@utils/id'

export function transformApplicationStabilityMonitoringConfig(config, type) {
  return {
    enableMonitoring: config.enableMonitoring,
    systemMonitoringTypes: config.systemMonitoringTypes,
    dataRetentionPeriod: config.dataRetentionPeriod,
    dataRetentionTimeUnit: config.dataRetentionTimeUnit,
    monitoringInterval: config.monitoringInterval,
    monitoringTimeUnit: config.monitoringTimeUnit,
    enableAlert: config.enableAlert,
    enableAlertForFileReplication: config.enableAlertForFileReplication,
    notifiedUserIds: config.notifiedUserIds,
  }
}

export function transformCacheInfo(cache) {
  return {
    id: generateId(),
    name: cache.name,
    memoryCostInKb: cache.memoryCostInKb,
    count: cache.count,
    localMapStatsJson: cache.localMapStatsJson,
  }
}

export function transformApplicationStabilityMonitoringData(data, type) {
  if (type === 'dc_dr') {
    return {
      id: data.id,
      connectivity: data.connectivity,
      dbClustering: data.dbClustering,
      replicationStatus: data.replicationStatus,
      master: data.masterServerProperties,
      slave: data.slaveServerProperties,
      masterServerTableProperties: data.masterServerTableProperties,
      slaveServerTableProperties: data.slaveServerTableProperties,
      alertTriggered: data.alertTriggered,
      createdAt: data.createdTime,
    }
  }
  if (type === 'serviceops') {
    const serverProperties = data.serverProperties || {}
    return {
      id: data.id,
      diskIO: serverProperties.diskIO,
      hostname: serverProperties.hostname,
      freeMemory: serverProperties.freeMemory,
      totalMemory: serverProperties.totalMemory,
      freeDiskSize: serverProperties.freeDiskSize,
      totalDiskSize: serverProperties.totalDiskSize,
      userCpuPercentage: serverProperties.userCpuPercentage,
      idealCpuPercentage: serverProperties.idealCpuPercentage,
      systemCpuPercentage: serverProperties.systemCpuPercentage,
      services: data.services,
    }
  }
  if (type === 'nginx') {
    const nginxStats = data.nginxStats || {}
    return {
      id: data.id,
      activeConnections: nginxStats.activeConnections,
      reading: nginxStats.reading,
      waiting: nginxStats.waiting,
      writing: nginxStats.writing,
      properties: data.properties,
    }
  }
  if (type === 'postgresql') {
    const { connections, size } = data.properties || {}
    return {
      id: data.id,
      archiver: connections.archiver,
      walwriter: connections.walwriter,
      checkpointer: connections.checkpointer,
      clientBackend: connections['client backend'],
      backgroundWriter: connections['background writer'],
      autovacuumLauncher: connections['autovacuum launcher'],
      logicalReplicationLauncher: connections['logical replication launcher'],
      flotoItsmDB: size.flotoitsmdb,
    }
  }
  if (type === 'elastic') {
    const esStates = data.esStats || {}
    return {
      id: data.id,
      status: esStates.status,
      timedOut: esStates.timed_out,
      clusterName: esStates.cluster_name,
      activeShards: esStates.active_shards,
      numberOfNodes: esStates.number_of_nodes,
      relocatingShards: esStates.relocating_shards,
      unassignedShards: esStates.unassigned_shards,
      initializingShards: esStates.initializing_shards,
      numberOfDataNodes: esStates.number_of_data_nodes,
      activePrimaryShards: esStates.active_primary_shards,
      numberOfPendingTasks: esStates.number_of_pending_tasks,
      delayedUnassignedShards: esStates.delayed_unassigned_shards,
      numberOfInFlightFetch: esStates.number_of_in_flight_fetch,
      activeShardsPercentAsNumber: esStates.active_shards_percent_as_number,
      taskMaxWaitingInQueueMillis: esStates.task_max_waiting_in_queue_millis,
      properties: data.properties,
    }
  }
  if (type === 'nsq') {
    const properties = data.properties || {}
    return {
      id: data.id,
      broadcastAddress: properties.broadcast_address,
      hostname: properties.hostname,
      httpPort: properties.http_port,
      startTime: properties.start_time,
      status: properties.status,
      tcpPort: properties.tcp_port,
      version: properties.version,
      topics: data.topics,
    }
  }
  return {}
}
