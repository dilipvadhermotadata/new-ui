// Geometry of the superseded graph, in Vue Flow coordinates. Node positions are
// top-left corners; the centre patch sits at the origin.
export const NODE_WIDTH = 208
export const NODE_HEIGHT = 62
export const COLUMN_GAP = 28
export const COLUMN_STEP = NODE_WIDTH + COLUMN_GAP
// Vertical gap between a node's bottom edge and its children's top edge.
export const LEVEL_GAP = 118
export const BUS_LABEL_WIDTH = 140

export const DOWN = 'superseded'
export const UP = 'superseded-by'

const dirSign = (direction) => (direction === UP ? -1 : 1)

/**
 * Row offset (top-left y) for a given depth, measured from the centre node's
 * own top-left. Depth 1 is the first ring of children.
 */
export function rowY(depth, direction) {
  const sign = dirSign(direction)
  const step = NODE_HEIGHT + LEVEL_GAP
  return sign > 0
    ? NODE_HEIGHT / 2 + LEVEL_GAP + (depth - 1) * step
    : -(NODE_HEIGHT / 2) - depth * step
}

/**
 * Width a subtree needs, so siblings can be packed without overlapping the
 * descendants of the sibling next to them.
 */
function subtreeWidth(node, childrenOf) {
  const kids = childrenOf(node)
  if (!kids.length) return COLUMN_STEP
  return kids.reduce((sum, kid) => sum + subtreeWidth(kid, childrenOf), 0)
}

/**
 * Tidy-tree placement: every node is centred over the block its descendants
 * occupy, which is what keeps the elbow edges from crossing.
 */
function place(node, depth, left, direction, childrenOf, out) {
  const width = subtreeWidth(node, childrenOf)
  const centreX = left + width / 2
  out.push({
    item: node,
    depth,
    x: centreX - NODE_WIDTH / 2,
    y: rowY(depth, direction),
  })

  let cursor = left
  childrenOf(node).forEach((kid) => {
    place(kid, depth + 1, cursor, direction, childrenOf, out)
    cursor += subtreeWidth(kid, childrenOf)
  })
  return width
}

/**
 * Lay one direction's forest out around x = 0. Returns
 * [{ item, depth, x, y }] with the whole block centred on the centre node.
 */
export function layoutBranch(roots, direction, childrenOf) {
  if (!roots.length) return []
  const total = roots.reduce((sum, root) => sum + subtreeWidth(root, childrenOf), 0)
  const placed = []
  let cursor = -total / 2
  roots.forEach((root) => {
    cursor += place(root, 1, cursor, direction, childrenOf, placed)
  })
  return placed
}

/**
 * Orthogonal "bus" path: down out of the source, across a shared horizontal
 * line at the midpoint, then down into the target, with rounded corners.
 */
export function elbowPath(sourceX, sourceY, targetX, targetY, radius = 16) {
  const midY = (sourceY + targetY) / 2
  const dx = targetX - sourceX
  const dy = targetY - sourceY
  const xDir = Math.sign(dx)
  const yDir = Math.sign(dy)
  const r = Math.min(radius, Math.abs(dy) / 2, Math.abs(dx) / 2)

  if (!xDir || !yDir || r < 1) return `M${sourceX},${sourceY} L${targetX},${targetY}`

  return [
    `M${sourceX},${sourceY}`,
    `L${sourceX},${midY - yDir * r}`,
    `Q${sourceX},${midY} ${sourceX + xDir * r},${midY}`,
    `L${targetX - xDir * r},${midY}`,
    `Q${targetX},${midY} ${targetX},${midY + yDir * r}`,
    `L${targetX},${targetY}`,
  ].join(' ')
}
