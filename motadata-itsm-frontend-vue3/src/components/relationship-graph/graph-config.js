// Injection keys — Vue Flow owns node rendering, so provide/inject is the only
// path from the graph host down to a custom node.
export const RELATIONSHIP_ADD_RELATION = Symbol('relationship-add-relation')
export const RELATIONSHIP_MODEL_COLOURS = Symbol('relationship-model-colours')
export const RELATIONSHIP_NODE_TYPES = Symbol('relationship-node-types')
export const RELATIONSHIP_OPEN_NODE = Symbol('relationship-open-node')
export const RELATIONSHIP_NODE_DETAILS = Symbol('relationship-node-details')

// Mirrors the server's default graphViewSetting, so Reset to Defaults matches
// what a user who never saved gets back from the preference API.
export const GRAPH_CONFIG_DEFAULTS = Object.freeze({
  locked: true,
  nodeDistance: 160,
  repulsion: 3.9,
  gravity: 0.82,
  minZoom: 0.45,
  maxZoom: 4.5,
  labelWidth: 260,
})

// Merge over defaults so a missing or partial saved setting never drops a field.
export function resolveGraphConfig(saved) {
  return { ...GRAPH_CONFIG_DEFAULTS, ...(saved && typeof saved === 'object' ? saved : {}) }
}
