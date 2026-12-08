export const NODE_TYPES = {
  trigger: 'trigger',
  if_else: 'if_else',
  action: 'action',
  wait_node: 'wait_node',
  wait_for: 'wait_node',
  wait_until: 'wait_node',
  branch: 'branch',
  merge: 'merge',
  loop: 'loop',
}

export const CONNECTION_TYPES = {
  SUCCESS: 'success',
  FAILURE: 'failure',
  CONDITION: 'condition',
  DEFAULT: 'default',
}

export const NODE_ACTIONS = {
  EDIT: 'edit',
  CLONE: 'clone',
  REPLACE: 'replace',
  SWAP: 'swap',
}

export const NODE_TYPES_DEFAULT_CONFIGURATION = {
  trigger: {
    configuration: {
      condition: {
        groups: [],
        operators: [],
      },
    },
  },
  if_else: {
    configuration: {
      condition: {
        groups: [],
        operators: [],
      },
    },
  },
  branch: {
    configuration: {
      branches: [],
      defaultBranch: null,
    },
  },
  action: {
    configuration: {
      actions: [],
    },
  },
  loop: {
    configuration: {
      condition: {
        groups: [],
        operators: [],
      },
      nodes: [],
      connections: [],
    },
  },
}
export const IF_ELSE_OPTIONS = ['true', 'false']
export const MERGE_OPTIONS = ['timeout', 'success']

// Maps a picker action key to its canvas node type. wait_for and wait_until both
// live on NODE_TYPES.wait_node; the distinction is configuration.waitType.
export function nodeTypeFromAction(action) {
  if (action === 'if_else') return NODE_TYPES.if_else
  if (action === 'wait_for' || action === 'wait_until') return NODE_TYPES.wait_node
  if (action === 'loop') return NODE_TYPES.loop
  if (action === 'branch') return NODE_TYPES.branch
  if (action === 'merge') return NODE_TYPES.merge
  return NODE_TYPES.action
}
