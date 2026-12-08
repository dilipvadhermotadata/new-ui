import { useRoute } from 'vue-router'

// Active-route matching for a recursive nested list (see <NestedListItem>).
//
// A node is "active" when its own `action` resolves to the current route; a
// branch is active when the node itself or any descendant is active. Generic —
// not tied to any one feature; any nav/menu tree can reuse it.
export function useNavActive() {
  const route = useRoute()

  // Match by route name plus a subset check on params and query.
  const matchesRoute = (action) => {
    if (!action || typeof action !== 'object') return false
    if (!action.name && !action.path) return false
    if (action.name && action.name !== route.name) return false
    const paramsMatch = Object.entries(action.params || {}).every(
      ([k, v]) => String(route.params[k]) === String(v)
    )
    const queryMatch = Object.entries(action.query || {}).every(
      ([k, v]) => String(route.query[k]) === String(v)
    )
    return paramsMatch && queryMatch
  }

  // True when the node itself or any descendant resolves to the current route.
  const isNodeActive = (node) =>
    matchesRoute(node?.action) || (node?.children || []).some(isNodeActive)

  // How tightly an action pins the route — more param/query keys = more specific.
  const specificity = (action) =>
    Object.keys(action?.params || {}).length + Object.keys(action?.query || {}).length

  // Two actions point at the exact same destination (same name + params + query).
  // Compared by value, not identity, so distinct nodes that resolve to the same URL
  // (e.g. a "Theme" parent and its default "Support Portal" child) are treated alike.
  const isSameTarget = (a, b) => {
    if (!a || !b || a.name !== b.name) return false
    const sameMap = (x, y) => {
      const xk = Object.keys(x || {})
      const yk = Object.keys(y || {})
      return xk.length === yk.length && xk.every((k) => String((y || {})[k]) === String(x[k]))
    }
    return sameMap(a.params, b.params) && sameMap(a.query, b.query)
  }

  // Among a nav tree, the SINGLE most specific node whose action matches the current
  // route (visiting descendants). When sibling links share name + params and differ only
  // by a query flag — e.g. Purchase "Custom Fields" (/form/purchase) vs "Price Fields"
  // (/form/purchase?fieldType=price), or print-template's `?type=` / asset-config's
  // `?tab=` children — a plain subset match lights up BOTH, because the query-less link
  // matches any superset of its (empty) query. Picking the most specific match keeps
  // exactly one node active, while still tolerating incidental query params (pagination,
  // tabs) on simpler links that have no more-specific matching sibling.
  const activeNodeFrom = (nodes) => {
    let best = null
    let bestScore = -1
    const visit = (list) => {
      for (const node of list || []) {
        if (node?.action && matchesRoute(node.action)) {
          const score = specificity(node.action)
          // On a specificity tie between a parent and its default child that
          // resolve to the same URL (Theme → Support Portal), prefer the leaf so
          // the header reads "Support Portal Theme" instead of "Theme".
          if (score > bestScore || (score === bestScore && best && isSameTarget(best.action, node.action))) {
            best = node
            bestScore = score
          }
        }
        if (node?.children) visit(node.children)
      }
    }
    visit(nodes)
    return best
  }

  // Same selection as activeNodeFrom, but yields just the winning action.
  const activeActionFrom = (nodes) => activeNodeFrom(nodes)?.action ?? null

  return { matchesRoute, isNodeActive, activeNodeFrom, activeActionFrom, isSameTarget }
}
