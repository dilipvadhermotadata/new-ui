import Constants from '@constants'
import moduleManager from '@modules'
import { getModulePluaralTranslator } from '@utils/get-module-translator'
import { __rootTc } from './translators'

// Print Template renders per module. Rather than land on a page with an in-page left
// tab to switch modules, each module's "Print Template" entry is a nested menu scoped
// to its OWN section's module(s) (e.g. Asset Management lists Asset + Asset Movement).
// Keeping each menu to its own module means the active highlight lands in exactly one
// place — listing every module under every entry would light up the selected module in
// all of them, since they share an identical route.
const __PRINT_TEMPLATE_MODULES = {
  [Constants.REQUEST]: { module: Constants.REQUEST, permission: 'admin.request_management' },
  [Constants.CHANGE]: { module: Constants.CHANGE, permission: 'admin.change_management' },
  [Constants.PURCHASE]: { module: Constants.PURCHASE, permission: 'admin.purchase_management' },
  [Constants.ASSET]: { module: Constants.ASSET, permission: 'admin.asset_management' },
  [Constants.ASSET_MOVEMENT]: { module: Constants.ASSET, permission: 'admin.asset_management' },
}

const __printTemplateChild = (type) => {
  const { module, permission } = __PRINT_TEMPLATE_MODULES[type]
  return {
    key: `print-template-${type}`,
    title: `${__rootTc(type)}`,
    action: moduleManager.getModuleRoute('print-template', '', {
      query: { type },
    }),
    isVisible: (ctx) => ctx.hasPermission(permission) && ctx.hasModule(module),
  }
}

export const __printTemplateChildren = (...types) => types.map(__printTemplateChild)

// Build a child (3rd-level) nav entry: it reuses the parent item's resolved
// route and layers the child's `query` (and/or `params`) on top, so a child
// points at the same page with the sub-section pre-selected.
export const buildChild = (parentAction, child) => {
  const base = parentAction || {}
  // Resolve i18n lazily here (buildChild runs inside moduleList(), after i18n init).
  // ITEM_META is evaluated eagerly at import time, so its children must NOT call the
  // translator directly — they pass a `titleKey` (+ optional `titleCount`) instead.
  // titleModule scopes the titleKey to a module's namespace (e.g. keys that only
  // exist under it-infrastructure-module); otherwise resolve at root scope.
  const translate = child.titleModule ? getModulePluaralTranslator(child.titleModule) : __rootTc
  const title = child.titleKey ? translate(child.titleKey, child.titleCount || 1) : child.title
  const shared = {
    key: child.key,
    title,
    icon: child.icon || null,
    badge: child.badge || null,
    // Optional gating predicate `isVisible(ctx)` — hides a sub-section when the
    // page itself wouldn't render its tab (license / permission / preference).
    isVisible: child.isVisible || null,
  }
  // Older inline children in __rawModuleList carry a full action object.
  // ITEM_META children supply only query/params deltas — derive from parent.
  const action =
    child.action && child.action.name
      ? child.action
      : {
          ...base,
          ...(child.query || base.query
            ? { query: { ...(base.query || {}), ...(child.query || {}) } }
            : {}),
          ...(child.params || base.params
            ? { params: { ...(base.params || {}), ...(child.params || {}) } }
            : {}),
        }
  // Recurse so 3rd-level grandchildren (e.g. Theme → portal sub-sections) are
  // carried through; each grandchild derives its route from this child's action.
  const grandchildren = child.children || []
  return {
    ...shared,
    action,
    ...(grandchildren.length
      ? { children: grandchildren.map((grandchild) => buildChild(action, grandchild)) }
      : {}),
  }
}
