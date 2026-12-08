// Asset/CMDB taxonomy for the shared relationship graph
// (src/components/relationship-graph) — passed in via its props.

// Ids are the server's `model` values, so a node matches when
// node.data.model === id.
export const NODE_TYPES = [
  { id: 'asset_hardware', labelKey: 'hardware_asset' },
  { id: 'asset_software', labelKey: 'software_asset' },
  { id: 'asset_non_it', labelKey: 'non_it_asset' },
  { id: 'asset_consumable', labelKey: 'consumable_asset' },
  { id: 'cmdb', labelKey: 'ci' },
  { id: 'department', labelKey: 'department' },
  // The server tags technician and requester targets alike as 'user'.
  { id: 'user', labelKey: 'user' },
  { id: 'technician', labelKey: 'technician' },
  { id: 'requester', labelKey: 'requester' },
  { id: 'user_group', labelKey: 'user_group' },
]

export const MODEL_COLOURS = {
  asset_hardware: 'var(--relationship-node-asset)',
  asset_software: 'var(--relationship-node-asset)',
  asset_non_it: 'var(--relationship-node-asset)',
  asset_consumable: 'var(--relationship-node-asset)',
  cmdb: 'var(--relationship-node-ci)',
  department: 'var(--relationship-node-org)',
  technician: 'var(--relationship-node-user)',
  requester: 'var(--relationship-node-user)',
  user: 'var(--relationship-node-user)',
  user_group: 'var(--relationship-node-user)',
}

// Models sharing a colour share a row.
export const LEGEND = [
  { id: 'asset', colour: 'var(--relationship-node-asset)', labelKey: 'assets' },
  { id: 'user', colour: 'var(--relationship-node-user)', labelKey: 'users' },
  { id: 'ci', colour: 'var(--relationship-node-ci)', labelKey: 'ci' },
  { id: 'org', colour: 'var(--relationship-node-org)', labelKey: 'department' },
]

/**
 * The graph hands back its own node shape (`label`/`subLabel`); the names and
 * asset type the toolbar and forms read live on the relation it was drawn from.
 */
export function selectedNodeFrom(data, relation = {}) {
  return {
    resourceId: data.resourceId,
    model: data.model,
    name: relation.name ?? data.subLabel,
    displayName: relation.displayName ?? data.label,
    assetTypeId: relation.assetTypeId,
    colourCode: relation.colourCode ?? data.colour,
  }
}
