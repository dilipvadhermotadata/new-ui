import { describe, it, expect, vi, beforeEach } from 'vitest'

const figlet = vi.hoisted(() => {
  const fn = vi.fn((text, options, cb) => cb(null, 'BANNER'))
  fn.parseFont = vi.fn()
  return fn
})

vi.mock('figlet', () => ({ default: figlet }))
vi.mock('figlet/importable-fonts/Block.js', () => ({ default: 'ANSI-SHADOW-FONT' }))

describe('greetings.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.resetModules()
    figlet.mockImplementation((text, options, cb) => cb(null, 'BANNER'))
  })

  it('prints the banner as soon as it is imported — no export to call', async () => {
    const mod = await import('../greetings.js')
    await vi.waitFor(() => expect(figlet).toHaveBeenCalled())
    expect(Object.keys(mod).filter((k) => k !== 'default')).toEqual([])
  })

  it('registers the bundled font before asking figlet to render', async () => {
    await import('../greetings.js')
    await vi.waitFor(() => expect(figlet).toHaveBeenCalled())
    expect(figlet.parseFont).toHaveBeenCalledWith('Ansi Shadow', 'ANSI-SHADOW-FONT')
    expect(figlet.parseFont.mock.invocationCallOrder[0]).toBeLessThan(
      figlet.mock.invocationCallOrder[0]
    )
  })

  it('renders the product name in that font', async () => {
    await import('../greetings.js')
    await vi.waitFor(() => expect(figlet).toHaveBeenCalled())
    expect(figlet).toHaveBeenCalledWith('MOTADATA', { font: 'Ansi Shadow' }, expect.any(Function))
  })

  it('loads figlet lazily, so it stays out of the initial bundle', async () => {
    expect(figlet).not.toHaveBeenCalled()
    await import('../greetings.js')
    await vi.waitFor(() => expect(figlet).toHaveBeenCalled())
  })

  it('swallows a render failure rather than breaking startup', async () => {
    figlet.mockImplementation((text, options, cb) => cb(new Error('no font'), undefined))
    await import('../greetings.js')
    await expect(vi.waitFor(() => expect(figlet).toHaveBeenCalled())).resolves.not.toThrow()
  })
})
