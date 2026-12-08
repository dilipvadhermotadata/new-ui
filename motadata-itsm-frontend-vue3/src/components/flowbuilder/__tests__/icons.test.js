import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockAddIcons = vi.hoisted(() => vi.fn())
vi.mock('@/assets/icons', () => ({ addIcons: mockAddIcons }))

describe('flowbuilder/icons', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
  })

  it('registers its font-awesome icons in one call on import', async () => {
    await import('../icons.js')

    expect(mockAddIcons).toHaveBeenCalledTimes(1)
    expect(Array.isArray(mockAddIcons.mock.calls[0][0])).toBe(true)
    expect(mockAddIcons.mock.calls[0][0]).toHaveLength(2)
  })

  it('exports the custom form-field svgs the palette draws with', async () => {
    const mod = await import('../icons.js')

    // one export per field type the flow builder can place
    expect(Object.keys(mod)).toEqual(
      expect.arrayContaining([
        'section',
        'textbox',
        'dropdown',
        'radio',
        'checkbox',
        'attachment',
        'label',
        'datetime',
        'number',
        'dependent',
        'api',
        'rating',
        'slider',
        'boolean',
      ])
    )
  })

  it('exports the ticket-field svgs too, so a flow can map onto them', async () => {
    const mod = await import('../icons.js')

    expect(Object.keys(mod)).toEqual(
      expect.arrayContaining([
        'urgency',
        'tags',
        'location',
        'description',
        'priority',
        'department',
        'impact',
        'requesterName',
      ])
    )
  })

  it('exports every name exactly once', async () => {
    const keys = Object.keys(await import('../icons.js'))
    expect(new Set(keys).size).toBe(keys.length)
  })
})
