import { NODE_TYPES, IF_ELSE_OPTIONS } from '@constants/workflowTypes'

// The connection rulebook, pure. Every function takes what it needs and returns
// a verdict; the provider owns the toasts, the re-entrancy guard and the
// remembered rejection. Failures carry an errorKey (an i18n key) instead of
// notifying, except where forceNotify preserves a legacy quirk (see below).

const WAIT_NODE_OPTIONS = ['success', 'timeout']

export function hasValidMaxWaitTime(maxWaitTime) {
  if (maxWaitTime === null || maxWaitTime === undefined || maxWaitTime === '') return false
  if (typeof maxWaitTime === 'number') return maxWaitTime > 0
  if (typeof maxWaitTime === 'string') return maxWaitTime.length > 0
  if (typeof maxWaitTime === 'object') return true
  return false
}

export function isWaitNodeWithBranches(node) {
  if (node.type !== NODE_TYPES.wait_node) return false
  const config = node.configuration || {}
  return config.waitType === 'wait_until_condition_met'
}

// The engine only walks connections forward, so an edge back into a node that
// already reaches the source never terminates. Covers inner-loop drags too: a
// loop repeats through the engine, not through a drawn edge.
export function wouldCreateCycle(connectionList, fromId, toId) {
  const visited = new Set()
  function dfs(nodeId) {
    if (nodeId === fromId) return true
    if (visited.has(nodeId)) return false
    visited.add(nodeId)
    const nextNodes = connectionList.filter((c) => c.from === nodeId).map((c) => c.to)
    return nextNodes.some(dfs)
  }
  return dfs(toId)
}

// The connectable output labels a source node still has free, given its
// existing outgoing connections.
export function availableLabelOptions(sourceNode, outgoing = []) {
  if (!sourceNode) return []
  const usedLabels = outgoing.map((c) => c.label)

  if (sourceNode.type === NODE_TYPES.if_else) {
    return IF_ELSE_OPTIONS.filter((l) => !usedLabels.includes(l)).map((label) => ({ label }))
  }

  if (
    sourceNode.type === NODE_TYPES.wait_node &&
    sourceNode.configuration?.waitType === 'wait_until_condition_met'
  ) {
    // Success path always; timeout path only when a valid maxWaitTime is set —
    // so the connectable options match the wait node's rendered ports (otherwise
    // a timeout-port drag without maxWaitTime would misroute, and a success-port
    // drag without maxWaitTime would find no option and fall back wrongly).
    const labels = hasValidMaxWaitTime(sourceNode.configuration?.maxWaitTime)
      ? WAIT_NODE_OPTIONS
      : ['success']
    return labels.filter((l) => !usedLabels.includes(l)).map((label) => ({ label }))
  }

  // Merge exposes success + timeout output ports (same as wait_until). Without
  // this, a manual drag from the timeout port found no matching option, so the
  // label fell back to validation (success) — the connection wrongly went to the
  // success path. Now the dragged sourceHandle ('timeout') resolves correctly.
  if (sourceNode.type === NODE_TYPES.merge) {
    return WAIT_NODE_OPTIONS.filter((l) => !usedLabels.includes(l)).map((label) => ({ label }))
  }

  if (sourceNode.type === NODE_TYPES.branch) {
    const branches = sourceNode.configuration?.branches || []
    const defaultBranch = sourceNode.configuration?.defaultBranch || null
    const usedBranchIds = outgoing.map((c) => c.branchId).filter(Boolean)
    const opts = branches
      // Exclude by branchId (new connections) OR a non-empty matching description
      // (older connections without branchId). Blank descriptions only filter by branchId
      // — matching blanks is what wrongly removed every unnamed branch once one was used.
      .filter(
        (b) =>
          !usedBranchIds.includes(b.branchId) &&
          !(b.description && usedLabels.includes(b.description))
      )
      .map((b) => ({ label: b.description, branchId: b.branchId }))
    if (
      defaultBranch &&
      !usedBranchIds.includes(defaultBranch.branchId) &&
      !usedLabels.includes('Default')
    ) {
      opts.push({ label: 'Default', branchId: defaultBranch.branchId })
    }
    return opts
  }

  return []
}

export function validateIfElse(sourceNode, outgoing = []) {
  if (sourceNode.type === NODE_TYPES.if_else) {
    if (outgoing.length >= 2) {
      return { isValid: false, errorKey: 'if_else_max_two_connections' }
    }

    const existingLabels = outgoing.map((conn) => conn.label)
    const availableLabels = IF_ELSE_OPTIONS.filter((label) => !existingLabels.includes(label))

    if (availableLabels.length === 0) {
      return { isValid: false, errorKey: 'if_else_both_branches_connected' }
    }

    return { isValid: true, label: availableLabels[0] }
  }

  return { isValid: true }
}

export function validateWaitNode(sourceNode, outgoing = []) {
  const config = sourceNode.configuration || {}
  const hasMaxWait = hasValidMaxWaitTime(config.maxWaitTime)

  const maxConnections = hasMaxWait ? 2 : 1
  if (outgoing.length >= maxConnections) {
    // legacy quirk, preserved: this branch always notified, even during the
    // suppressed drag-frame probe
    return { isValid: false, errorKey: 'wait_node_max_connections', forceNotify: true }
  }

  const existingLabels = outgoing.map((conn) => conn.label)
  const availableLabels = WAIT_NODE_OPTIONS.filter(
    (label) => !existingLabels.includes(label)
  ).filter((label) => label !== 'timeout' || hasMaxWait)

  if (availableLabels.length === 0) {
    return { isValid: false, errorKey: 'wait_node_all_labels_used' }
  }

  return { isValid: true, label: availableLabels[0] }
}

export function validateBranch(sourceNode, outgoing = []) {
  const branches = sourceNode.configuration?.branches || []
  const defaultBranch = sourceNode.configuration?.defaultBranch || null

  if (branches.length === 0) {
    return { isValid: false, errorKey: 'configure_branches_before_connecting' }
  }

  const maxConnections = branches.length + (defaultBranch ? 1 : 0)
  if (outgoing.length >= maxConnections) {
    return { isValid: false, errorKey: 'branch_all_branches_connected' }
  }

  const usedLabels = outgoing.map((c) => c.label)
  const usedBranchIds = outgoing.map((c) => c.branchId).filter(Boolean)

  const availableBranch = branches.find(
    // Identity is branchId. The label check only guards NAMED branches (legacy
    // connections without a branchId); matching blank descriptions collided every
    // unnamed branch once one was used — AW-branch-blank.
    (b) =>
      !usedBranchIds.includes(b.branchId) && !(b.description && usedLabels.includes(b.description))
  )
  if (availableBranch) {
    return { isValid: true, label: availableBranch.description, branchId: availableBranch.branchId }
  }

  if (
    defaultBranch &&
    !usedBranchIds.includes(defaultBranch.branchId) &&
    !usedLabels.includes('Default')
  ) {
    return { isValid: true, label: 'Default', branchId: defaultBranch.branchId }
  }

  return { isValid: false, errorKey: 'branch_all_branches_connected' }
}

/**
 * The full connection check, in the provider's original order: same scope →
 * no cycle → target is not a trigger → target has no input unless merge →
 * source output capacity → per-type checks.
 *
 * Returns { isValid: true, label?, branchId? } or
 * { isValid: false, errorKey?, forceNotify?, silent? } — silent marks the two
 * refusals that never toasted (missing node, trigger target).
 */
export function checkConnection({ sourceNode, targetNode, allConnections, outgoing }) {
  if (!sourceNode || !targetNode) return { isValid: false, silent: true }

  // Both ends must live in the SAME scope (both top-level, or both inside the
  // same loop). handleConnectionEnd can only file an edge into one scope, so a
  // cross-scope drag would land in the top-level list and reference a node that
  // isn't there.
  if ((sourceNode.parentNodeId || null) !== (targetNode.parentNodeId || null)) {
    return { isValid: false, errorKey: 'connection_same_loop_only' }
  }

  if (wouldCreateCycle(allConnections, sourceNode.id, targetNode.id)) {
    return { isValid: false, errorKey: 'connection_would_create_loop' }
  }

  const hasInputConnection = allConnections.some((conn) => conn.to === targetNode.id)

  if (targetNode.type === NODE_TYPES.trigger) {
    return { isValid: false, silent: true }
  }

  if (hasInputConnection && targetNode.type !== NODE_TYPES.merge) {
    return { isValid: false, errorKey: 'node_already_has_input_connection' }
  }

  const waitNodeHasMaxWaitTime =
    sourceNode.type === NODE_TYPES.wait_node &&
    sourceNode.configuration?.waitType === 'wait_until_condition_met' &&
    hasValidMaxWaitTime(sourceNode.configuration?.maxWaitTime)

  const multiOutputNodeTypes = [
    NODE_TYPES.if_else,
    NODE_TYPES.trigger,
    NODE_TYPES.branch,
    NODE_TYPES.merge,
  ]
  const allowsMultipleOutputs =
    multiOutputNodeTypes.includes(sourceNode.type) || waitNodeHasMaxWaitTime

  if (!allowsMultipleOutputs && outgoing.length >= 1) {
    return { isValid: false, errorKey: 'node_already_has_output_connection' }
  }

  const ifElseValidation = validateIfElse(sourceNode, outgoing)
  if (!ifElseValidation.isValid) return ifElseValidation

  if (waitNodeHasMaxWaitTime) {
    return validateWaitNode(sourceNode, outgoing)
  }

  if (sourceNode.type === NODE_TYPES.branch) {
    return validateBranch(sourceNode, outgoing)
  }

  return ifElseValidation
}
