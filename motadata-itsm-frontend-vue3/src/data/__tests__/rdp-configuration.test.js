import { describe, it, expect } from 'vitest'

import {
  transformRDPRecording,
  transformRdpConfiguration,
  transformRdpConfigurationForServer,
  transformRdpAgents,
} from '@data/rdp-configuration'

describe('rdp-configuration.js', () => {
  describe('transformRDPRecording', () => {
    it('transforms RDP recording', () => {
      const result = transformRDPRecording({
        id: 1,
        fileName: 'recording.rdp',
        status: 'completed',
        createdTime: 1000,
        converted: true,
        m4vFileName: 'recording.m4v',
        m4vFileSize: 2048,
        playUrl: '/play/1',
      })
      expect(result.id).toBe(1)
      expect(result.createdAt).toBe(1000)
      expect(result.converted).toBe(true)
      expect(result.playUrl).toBe('/play/1')
    })
  })

  describe('transformRdpConfiguration', () => {
    it('transforms RDP configuration', () => {
      const result = transformRdpConfiguration({
        enableRdp: true,
        enableVideoRecording: true,
        removeOlderRecordings: true,
        duration: 30,
        connectionType: 'direct',
        rdpConfigType: 'mesh',
        meshServerIp: '10.0.0.1',
        sshPort: 22,
      })
      expect(result.enableRdp).toBe(true)
      expect(result.connectionType).toBe('direct')
      expect(result.rdpConfigType).toBe('mesh')
    })

    it('defaults durationUnit to days', () => {
      const result = transformRdpConfiguration({
        enableRdp: true,
      })
      expect(result.durationUnit).toBe('days')
      expect(result.cleanRdpEventDataDurationUnit).toBe('days')
    })
  })

  describe('transformRdpConfigurationForServer', () => {
    it('transforms for server', () => {
      const result = transformRdpConfigurationForServer({
        enableRdp: true,
        enableVideoRecording: true,
        duration: 30,
        durationUnit: 'hours',
        connectionType: 'direct',
      })
      expect(result.enableRdp).toBe(true)
      expect(result.durationUnit).toBe('hours')
    })
  })

  describe('transformRdpAgents', () => {
    it('transforms RDP agents', () => {
      const result = transformRdpAgents({
        id: 1,
        name: 'Agent 1',
        hostName: 'host1',
        ipAddress: '10.0.0.1',
        uuid: 'uuid-1',
        agentVersion: '2.0',
        active: true,
        removed: false,
        assetId: 5,
      })
      expect(result.id).toBe(1)
      expect(result.active).toBe(true)
      expect(result.archived).toBe(false)
    })
  })
})
