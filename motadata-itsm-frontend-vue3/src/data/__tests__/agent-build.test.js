import { describe, it, expect } from 'vitest'
import { transformAgentBuild } from '@data/agent-build'

describe('agent-build.js', () => {
  it('maps all fields and computes groupByKey', () => {
    const result = transformAgentBuild({
      id: 1,
      platform: 'windows',
      arch: 'x64',
      agentBuildAttachment: { url: '/file' },
      agentType: 'desktop',
      version: '2.0',
    })
    expect(result).toEqual({
      id: 1,
      platform: 'windows',
      arch: 'x64',
      build: { url: '/file' },
      agentType: 'desktop',
      version: '2.0',
      groupByKey: 'windows$#$x64',
    })
  })
})
