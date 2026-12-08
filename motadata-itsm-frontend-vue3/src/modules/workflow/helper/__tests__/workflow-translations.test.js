import { describe, it, expect } from 'vitest'
import { workflowTranslations } from '../workflow-translations'

describe('workflow-translations', () => {
  it('exports workflowTranslations object', () => {
    expect(workflowTranslations).toBeDefined()
    expect(typeof workflowTranslations).toBe('object')
  })

  it('contains en locale', () => {
    expect(workflowTranslations.en).toBeDefined()
    expect(typeof workflowTranslations.en).toBe('object')
  })

  it('has if_else_max_connections key', () => {
    expect(workflowTranslations.en.if_else_max_connections).toBe(
      'An IF/ELSE node can only have two outgoing connections'
    )
  })

  it('has if_else_labels_used key', () => {
    expect(workflowTranslations.en.if_else_labels_used).toBe(
      'Both YES and NO branches are already connected'
    )
  })

  it('has node_already_has_input key', () => {
    expect(workflowTranslations.en.node_already_has_input).toBe(
      'This node already has an input connection'
    )
  })

  it('has node_already_has_output key', () => {
    expect(workflowTranslations.en.node_already_has_output).toBe(
      'This node already has an output connection.'
    )
  })

  it('has error key', () => {
    expect(workflowTranslations.en.error).toBe('Error')
  })

  it('default export matches named export', async () => {
    const mod = await import('../workflow-translations')
    expect(mod.default).toEqual(mod.workflowTranslations)
  })
})
