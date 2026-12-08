// Mock cytoscape for tests — avoids heavy DOM dependency
const cy = {
  on: () => cy,
  off: () => cy,
  fit: () => cy,
  center: () => cy,
  zoom: () => 1,
  pan: () => ({ x: 0, y: 0 }),
  resize: () => cy,
  destroy: () => {},
  elements: () => ({ length: 0 }),
  nodes: () => ({ length: 0 }),
  edges: () => ({ length: 0 }),
  layout: () => ({ run: () => {}, stop: () => {} }),
  panzoom: () => cy,
  nodeHtmlLabel: () => {},
}

function Cytoscape() { return cy }
Cytoscape.use = () => {}

export default Cytoscape
