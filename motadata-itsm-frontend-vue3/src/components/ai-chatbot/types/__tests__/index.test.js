import { describe, it, expect } from 'vitest'
import { fieldLabel, findTool, toolDisplayName } from '../index'

const tools = [
  { id: 'reply_to_requester', name: 'Reply To Requester' },
  { id: 'builtin_web_search', name: 'Web Search', notShownToUser: ['api_key'] },
]

describe('fieldLabel', () => {
  it('turns a snake_case name into a label and raises only the first letter', () => {
    expect(fieldLabel('cc_emails')).toBe('Cc emails')
    expect(fieldLabel('request_id')).toBe('Request id')
    expect(fieldLabel('ID')).toBe('ID')
    expect(fieldLabel('_mcp_answer')).toBe('Mcp answer')
    expect(fieldLabel(42)).toBe('42')
  })
})

describe('findTool', () => {
  it('finds a tool by id, by name, and a built-in tool by its bare name', () => {
    expect(findTool(tools, 'reply_to_requester')?.name).toBe('Reply To Requester')
    expect(findTool(tools, 'Reply To Requester')?.id).toBe('reply_to_requester')
    expect(findTool(tools, 'web_search')?.notShownToUser).toEqual(['api_key'])
  })

  it('finds nothing for no name, no tools or an unknown tool', () => {
    expect(findTool(tools, undefined)).toBeNull()
    expect(findTool(undefined, 'web_search')).toBeNull()
    expect(findTool(tools, 'unknown_tool')).toBeNull()
  })
})

describe('toolDisplayName', () => {
  it('uses the catalogue name, and title-cases an unknown tool keeping its module', () => {
    expect(toolDisplayName(tools, 'web_search')).toBe('Web Search')
    expect(toolDisplayName(tools, 'request__search')).toBe('Request Search')
    expect(toolDisplayName(tools, '')).toBe('')
  })
})
