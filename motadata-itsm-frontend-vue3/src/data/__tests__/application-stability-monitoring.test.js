import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

import {
  transformApplicationStabilityMonitoringConfig,
  transformCacheInfo,
  transformApplicationStabilityMonitoringData,
} from '@data/application-stability-monitoring'

describe('application-stability-monitoring.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformApplicationStabilityMonitoringConfig', () => {
    it('transforms config fields', () => {
      const result = transformApplicationStabilityMonitoringConfig({
        enableMonitoring: true,
        systemMonitoringTypes: ['cpu', 'memory'],
        dataRetentionPeriod: 30,
        dataRetentionTimeUnit: 'days',
        monitoringInterval: 5,
        monitoringTimeUnit: 'minutes',
        enableAlert: true,
        enableAlertForFileReplication: false,
        notifiedUserIds: [1, 2],
      })
      expect(result.enableMonitoring).toBe(true)
      expect(result.systemMonitoringTypes).toEqual(['cpu', 'memory'])
      expect(result.dataRetentionPeriod).toBe(30)
      expect(result.notifiedUserIds).toEqual([1, 2])
    })
  })

  describe('transformCacheInfo', () => {
    it('transforms cache info with generated id', () => {
      const result = transformCacheInfo({
        name: 'main-cache',
        memoryCostInKb: 1024,
        count: 500,
        localMapStatsJson: '{}',
      })
      expect(result.id).toBe('mock-guid')
      expect(result.name).toBe('main-cache')
      expect(result.memoryCostInKb).toBe(1024)
      expect(result.count).toBe(500)
    })
  })

  describe('transformApplicationStabilityMonitoringData', () => {
    it('transforms dc_dr type data', () => {
      const result = transformApplicationStabilityMonitoringData(
        {
          id: 1,
          connectivity: true,
          dbClustering: false,
          replicationStatus: 'ok',
          masterServerProperties: { cpu: 50 },
          slaveServerProperties: { cpu: 30 },
          masterServerTableProperties: [],
          slaveServerTableProperties: [],
          alertTriggered: false,
          createdTime: 1000,
        },
        'dc_dr'
      )
      expect(result.id).toBe(1)
      expect(result.connectivity).toBe(true)
      expect(result.master).toEqual({ cpu: 50 })
      expect(result.createdAt).toBe(1000)
    })

    it('transforms serviceops type data', () => {
      const result = transformApplicationStabilityMonitoringData(
        {
          id: 2,
          serverProperties: {
            diskIO: 100,
            hostname: 'srv1',
            freeMemory: 4096,
            totalMemory: 16384,
            freeDiskSize: 50000,
            totalDiskSize: 100000,
            userCpuPercentage: 25,
            idealCpuPercentage: 10,
            systemCpuPercentage: 15,
          },
          services: ['svc1'],
        },
        'serviceops'
      )
      expect(result.hostname).toBe('srv1')
      expect(result.freeMemory).toBe(4096)
    })

    it('transforms nginx type data', () => {
      const result = transformApplicationStabilityMonitoringData(
        {
          id: 3,
          nginxStats: {
            activeConnections: 100,
            reading: 5,
            waiting: 10,
            writing: 3,
          },
          properties: {},
        },
        'nginx'
      )
      expect(result.activeConnections).toBe(100)
      expect(result.reading).toBe(5)
    })

    it('transforms postgresql type data', () => {
      const result = transformApplicationStabilityMonitoringData(
        {
          id: 4,
          properties: {
            connections: {
              archiver: 1,
              walwriter: 1,
              checkpointer: 1,
              'client backend': 10,
              'background writer': 1,
              'autovacuum launcher': 1,
              'logical replication launcher': 0,
            },
            size: { flotoitsmdb: 5000 },
          },
        },
        'postgresql'
      )
      expect(result.clientBackend).toBe(10)
      expect(result.flotoItsmDB).toBe(5000)
    })

    it('transforms elastic type data', () => {
      const result = transformApplicationStabilityMonitoringData(
        {
          id: 5,
          esStats: {
            status: 'green',
            timed_out: false,
            cluster_name: 'es-cluster',
            active_shards: 50,
            number_of_nodes: 3,
          },
        },
        'elastic'
      )
      expect(result.status).toBe('green')
      expect(result.numberOfNodes).toBe(3)
    })

    it('transforms nsq type data', () => {
      const result = transformApplicationStabilityMonitoringData(
        {
          id: 6,
          properties: {
            broadcast_address: '10.0.0.1',
            hostname: 'nsq1',
            http_port: 4151,
            start_time: 1000,
            status: 'running',
            tcp_port: 4150,
            version: '1.2.0',
          },
          topics: ['topic1'],
        },
        'nsq'
      )
      expect(result.hostname).toBe('nsq1')
      expect(result.httpPort).toBe(4151)
    })

    it('returns empty object for unknown type', () => {
      const result = transformApplicationStabilityMonitoringData({}, 'unknown')
      expect(result).toEqual({})
    })
  })
})
