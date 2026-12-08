import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---- top-level mocks ----
// cytoscape-node-html-label, cytoscape-panzoom, cytoscape-dagre are already
// aliased to lightweight stubs in vitest.config.js — no vi.mock needed.

// Mock Cytoscape itself to avoid DOM/canvas dependency in tests
const { MockCytoscape, mockCyInstance, mockPanzoom } = vi.hoisted(() => {
  const mockPanzoom = vi.fn()
  const mockCyInstance = { panzoom: mockPanzoom }
  const MockCytoscape = vi.fn(() => mockCyInstance)
  MockCytoscape.use = vi.fn()
  return { MockCytoscape, mockCyInstance, mockPanzoom }
})

vi.mock('cytoscape', () => ({
  default: MockCytoscape,
}))

import buildGraph from '../../components/relationship/graph-builder'

describe('graph-builder', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    MockCytoscape.mockReturnValue(mockCyInstance)
  })

  it('exports a function as the default export', () => {
    expect(typeof buildGraph).toBe('function')
  })

  it('calls Cytoscape with container, nodes, and edges', () => {
    const container = document.createElement('div')
    const nodes = [{ data: { id: 'n1' } }]
    const edges = [{ data: { id: 'e1', source: 'n1', target: 'n2' } }]

    buildGraph(container, nodes, edges)

    expect(MockCytoscape).toHaveBeenCalledWith(
      expect.objectContaining({
        container,
        elements: { nodes, edges },
      })
    )
  })

  it('uses default dagre layout when layoutOptions is not provided', () => {
    const container = document.createElement('div')
    buildGraph(container, [], [])

    const callArg = MockCytoscape.mock.calls[0][0]
    expect(callArg.layout).toMatchObject({
      name: 'dagre',
      fit: false,
      animate: false,
      nodeSep: 100,
      edgeSep: 150,
      rankSep: 200,
      padding: 50,
      rankDir: 'LR',
      nodeDimensionsIncludeLabels: true,
    })
  })

  it('uses provided layoutOptions when passed', () => {
    const container = document.createElement('div')
    const customLayout = { name: 'breadthfirst', fit: true }
    buildGraph(container, [], [], customLayout)

    const callArg = MockCytoscape.mock.calls[0][0]
    expect(callArg.layout).toEqual(customLayout)
  })

  it('uses default dagre layout when layoutOptions is null', () => {
    const container = document.createElement('div')
    buildGraph(container, [], [], null)

    const callArg = MockCytoscape.mock.calls[0][0]
    expect(callArg.layout.name).toBe('dagre')
  })

  it('initialises panzoom on the cy instance with minZoom: 0.5', () => {
    buildGraph(document.createElement('div'), [], [])
    expect(mockPanzoom).toHaveBeenCalledWith({ minZoom: 0.5 })
  })

  it('returns the cytoscape instance', () => {
    const result = buildGraph(document.createElement('div'), [], [])
    expect(result).toBe(mockCyInstance)
  })

  it('passes style array to Cytoscape', () => {
    buildGraph(document.createElement('div'), [], [])
    const callArg = MockCytoscape.mock.calls[0][0]
    expect(Array.isArray(callArg.style)).toBe(true)
    expect(callArg.style.length).toBeGreaterThan(0)
  })

  it('includes node, edge, selected, and edge[label] selectors in style', () => {
    buildGraph(document.createElement('div'), [], [])
    const { style } = MockCytoscape.mock.calls[0][0]
    const selectors = style.map((s) => s.selector)
    expect(selectors).toContain('node')
    expect(selectors).toContain('edge')
    expect(selectors).toContain(':selected')
    expect(selectors).toContain('edge[label]')
  })

  it('sets node background-color to white', () => {
    buildGraph(document.createElement('div'), [], [])
    const { style } = MockCytoscape.mock.calls[0][0]
    const nodeStyle = style.find((s) => s.selector === 'node')
    expect(nodeStyle.style['background-color']).toBe('white')
  })

  it('sets edge curve-style to bezier', () => {
    buildGraph(document.createElement('div'), [], [])
    const { style } = MockCytoscape.mock.calls[0][0]
    const edgeStyle = style.find((s) => s.selector === 'edge')
    expect(edgeStyle.style['curve-style']).toBe('bezier')
  })

  it('handles empty nodes and edges without throwing', () => {
    expect(() => buildGraph(document.createElement('div'), [], [])).not.toThrow()
  })

  it('forwards multiple nodes and edges to Cytoscape elements', () => {
    const nodes = [{ data: { id: 'a' } }, { data: { id: 'b' } }]
    const edges = [
      { data: { id: 'e1', source: 'a', target: 'b' } },
      { data: { id: 'e2', source: 'b', target: 'a' } },
    ]
    buildGraph(document.createElement('div'), nodes, edges)
    const callArg = MockCytoscape.mock.calls[0][0]
    expect(callArg.elements.nodes).toBe(nodes)
    expect(callArg.elements.edges).toBe(edges)
  })
})
