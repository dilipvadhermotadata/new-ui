import { describe, it, expect, beforeAll } from 'vitest'
import i18n from '@/i18n'
import {
  getNodeInfo,
  getNodeInfoForCategory,
  getModuleKeyForCategory,
  getModuleNodes,
  getFieldInfo,
  parseOutput,
} from '../node-info'

// Node text is locale-driven now (no bundled English). Seed the test i18n with the
// workflow messages these assertions reference — mirrors what the backend en.json ships.
beforeAll(() => {
  i18n.global.mergeLocaleMessage('en', {
    // node-info.js reads text under the workflow module's translationKey namespace
    // (getModuleTranslator('advance-workflow-module') + wfNodeTree's msgs[key].wf_node),
    // so the seed must be nested under that key — NOT at the top level.
    'advance-workflow-module': {
      wf_node: {
        request: {
          create_incident: {
            name: 'Create Incident',
            description: 'Creates a Incident request in the system.',
            howToUse: 'Select the fields you want to set.',
            output: 'The created Incident is available in later steps.',
          },
        },
        flows: {
          if_else: {
            name: 'If / Else',
            description: 'Branches the workflow based on a condition.',
          },
        },
        asset_hardware: {
          create_entry: { name: 'Create Hardware Asset', description: 'Creates a hardware asset.' },
        },
        announcement: {
          create_announcement: {
            name: 'Create Announcement',
            description: 'Publishes an announcement.',
          },
        },
      },
      wf_field_info: {
        'Source Node': 'Choose the previous step you want to apply this action on',
      },
    },
  })
})

describe('node-info accessors', () => {
  it('getNodeInfo resolves a real module + action key', () => {
    const info = getNodeInfo('request', 'create_incident')
    expect(info).toBeTruthy()
    expect(info.description).toContain('Incident')
  })

  it('getNodeInfo returns null for unknown module/action', () => {
    expect(getNodeInfo('request', 'nope')).toBeNull()
    expect(getNodeInfo('nope', 'create_incident')).toBeNull()
  })

  it('flows are keyed by action key', () => {
    expect(getNodeInfo('flows', 'if_else')).toBeTruthy()
  })

  it('getModuleNodes returns an array of entries with actionKey', () => {
    const nodes = getModuleNodes('request')
    expect(Array.isArray(nodes)).toBe(true)
    expect(nodes[0]).toHaveProperty('actionKey')
  })

  it('getFieldInfo returns help text for a known field', () => {
    expect(typeof getFieldInfo('Source Node')).toBe('string')
    expect(getFieldInfo('nope')).toBe('')
  })
})

describe('getModuleKeyForCategory', () => {
  it('maps flows by type', () => {
    expect(getModuleKeyForCategory({ type: 'flows', key: 'if_else' })).toBe('flows')
  })

  it('maps direct module keys', () => {
    expect(getModuleKeyForCategory({ key: 'request' })).toBe('request')
  })

  it('aliases backend spellings to canonical keys', () => {
    expect(getModuleKeyForCategory({ key: 'hardware_asset' })).toBe('asset_hardware')
    expect(getModuleKeyForCategory({ key: 'annoucement' })).toBe('announcement')
  })

  it('returns empty for unknown categories', () => {
    expect(getModuleKeyForCategory({ key: 'mystery' })).toBe('')
    expect(getModuleKeyForCategory(null)).toBe('')
  })
})

describe('getNodeInfoForCategory', () => {
  it('resolves via category + action key', () => {
    const info = getNodeInfoForCategory({ type: 'flows', key: 'if_else' }, 'if_else')
    expect(info).toBeTruthy()
    expect(info.description.length).toBeGreaterThan(0)
  })
})

describe('parseOutput', () => {
  it('returns [] for empty output', () => {
    expect(parseOutput('')).toEqual([])
  })

  it('parses bullet lines and colour tone', () => {
    const lines = parseOutput('• If : matched\n• Else : not matched')
    expect(lines).toHaveLength(2)
    expect(lines[0]).toMatchObject({ text: 'If : matched', bullet: true, tone: 'positive' })
    expect(lines[1]).toMatchObject({ text: 'Else : not matched', bullet: true, tone: 'negative' })
  })

  it('treats non-bullet lines as neutral plain text', () => {
    const lines = parseOutput('Returns the created record.')
    expect(lines[0]).toMatchObject({ bullet: false, tone: 'neutral' })
  })
})
