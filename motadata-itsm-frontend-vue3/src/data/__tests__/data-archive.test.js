import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@data/report', () => ({
  tranformFlotoScheduleForServer: vi.fn((s) => ({ mockedServer: true })),
  transformFlotoSchedule: vi.fn((s) => ({ mockedSchedule: true })),
}))
vi.mock('@constants', () => ({
  default: { PROJECT: 'project' },
}))

import {
  transformDataArchive,
  transformDataArchiveForServer,
  transformFieldAttributes,
  transformDataPurge,
  transformDataPurgeForServer,
  transformNetworkTroubleshooting,
  transformNetworkTroubleshootingForServer,
  transformPingForServer,
  transformTelnetForServer,
  transformTracerouteForServer,
  transformNSLookupForServer,
} from '@data/data-archive'

describe('data-archive.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformDataArchive', () => {
    it('transforms data archive', () => {
      const result = transformDataArchive({
        id: 1,
        disabled: false,
        lastFiredTime: 1000,
        nextFireTime: 2000,
        statusId: 5,
        model: 'request',
        durationBefore: 30,
        durationBeforeUnit: 'days',
      })
      expect(result.id).toBe(1)
      expect(result.status).toBe(true)
      expect(result.statusId).toBe(5)
    })

    it('uses statusName for project model', () => {
      const result = transformDataArchive({
        id: 1,
        disabled: true,
        model: 'project',
        statusName: 'completed',
      })
      expect(result.status).toBe(false)
      expect(result.statusId).toBe('completed')
    })
  })

  describe('transformDataArchiveForServer', () => {
    it('transforms for server', () => {
      const result = transformDataArchiveForServer({
        status: true,
        statusId: 5,
        model: 'request',
        durationBefore: 30,
        durationBeforeUnit: 'days',
        attributes: { archiveTask: true },
      })
      expect(result.disabled).toBe(false)
      expect(result.statusId).toBe(5)
      expect(result.attributes.archiveTask).toBe('true')
    })

    it('defaults archiveTask to false string', () => {
      const result = transformDataArchiveForServer({
        status: false,
        model: 'request',
      })
      expect(result.attributes.archiveTask).toBe('false')
    })
  })

  describe('transformFieldAttributes', () => {
    it('converts archiveTask string to boolean', () => {
      expect(transformFieldAttributes({ archiveTask: 'true' }).archiveTask).toBe(true)
      expect(transformFieldAttributes({ archiveTask: 'false' }).archiveTask).toBe(false)
    })

    it('passes through other attributes', () => {
      expect(transformFieldAttributes({ foo: 'bar' }).foo).toBe('bar')
    })
  })

  describe('transformDataPurge', () => {
    it('transforms data purge', () => {
      const result = transformDataPurge({
        id: 1,
        disabled: true,
        lastFiredTime: 1000,
        durationBefore: 90,
        model: 'request',
      })
      expect(result.status).toBe(false)
      expect(result.durationBefore).toBe(90)
    })
  })

  describe('transformDataPurgeForServer', () => {
    it('transforms purge for server', () => {
      const result = transformDataPurgeForServer({
        status: true,
        model: 'request',
        durationBefore: 90,
      })
      expect(result.disabled).toBe(false)
    })
  })

  describe('transformNetworkTroubleshooting', () => {
    it('transforms network troubleshooting data', () => {
      const result = transformNetworkTroubleshooting({
        id: 1,
        command: 'ping',
        ipAddress: '10.0.0.1',
        retryCount: 3,
        timeout: 30,
      })
      expect(result.command).toBe('ping')
      expect(result.ipAddress).toBe('10.0.0.1')
    })
  })

  describe('transformNetworkTroubleshootingForServer', () => {
    it('transforms ping for server', () => {
      const result = transformNetworkTroubleshootingForServer({
        command: 'ping',
        ipAddress: '10.0.0.1',
        retryCount: 3,
        timeout: 30,
        pingPackateSize: 64,
      })
      expect(result.command).toBe('ping')
      expect(result.ipAddress).toBe('10.0.0.1')
    })

    it('transforms telnet for server', () => {
      const result = transformNetworkTroubleshootingForServer({
        command: 'telnet',
        hostName: 'server1',
        port: 22,
        timeout: 30,
      })
      expect(result.command).toBe('telnet')
      expect(result.hostName).toBe('server1')
    })

    it('transforms traceroute for server', () => {
      const result = transformNetworkTroubleshootingForServer({
        command: 'traceroute',
        hostName: 'server1',
      })
      expect(result.command).toBe('traceroute')
    })

    it('transforms nslookup for server', () => {
      const result = transformNetworkTroubleshootingForServer({
        command: 'nslookup',
        hostName: 'server1',
      })
      expect(result.command).toBe('nslookup')
    })
  })

  // The backend persists the chosen unit and returns it verbatim, so the transforms must not
  // convert years into months — doing so would double-convert against the server.
  describe('years retention unit round-trip', () => {
    it.each([
      ['archive', transformDataArchive, transformDataArchiveForServer],
      ['purge', transformDataPurge, transformDataPurgeForServer],
    ])('passes years through both %s transforms untouched', (_name, fromServer, toServer) => {
      const payload = { durationBefore: 10, durationBeforeUnit: 'years' }

      const read = fromServer(payload)
      expect(read.durationBefore).toBe(10)
      expect(read.durationBeforeUnit).toBe('years')

      const write = toServer(read)
      expect(write.durationBefore).toBe(10)
      expect(write.durationBeforeUnit).toBe('years')
    })
  })
})
