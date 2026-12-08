import { computed, ref } from 'vue'
import constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { useOrganizationComputed } from '@/state/organization/helpers'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { searchList } from '@utils/arr'
import { getRootPluaralTranslator } from '@utils/get-module-translator'
import { getAssetConfigurationSupportedDataApi } from '@/modules/asset-management/api/asset-configuration-api'
import { moduleList, moduleGroups } from './admin-module-map'

const __rootTc = getRootPluaralTranslator()

// ── Dynamic sub-sections for Asset Configuration ──────────────────────────────
// Unlike other modules whose tabs are fixed, Asset Configuration's tabs are
// backend-driven (GET /asset/configuration/supporteddata), so they can't be
// declared statically in ITEM_META. Fetch the supported types once (shared across
// all sidebar mounts) and surface them as dynamic children; the `categories`
// computed re-runs reactively when this ref resolves.
const assetConfigTabs = ref([])
let assetConfigRequested = false
const ensureAssetConfigTabs = () => {
  if (assetConfigRequested) return
  assetConfigRequested = true
  getAssetConfigurationSupportedDataApi()
    .then((data) => {
      assetConfigTabs.value = (data || []).map((a) => a.assetConfigurationType.toLowerCase())
    })
    .catch(() => {
      assetConfigRequested = false // allow a retry on a later mount
    })
}

// Attach the backend-driven tabs as children on the asset-configuration item,
// deriving each leaf's route (?tab=) from the item's own action. No-op otherwise.
const withDynamicChildren = (item) => {
  if (item.key !== 'asset-configuration') return item
  ensureAssetConfigTabs()
  const base = item.action || {}
  return {
    ...item,
    children: assetConfigTabs.value.map((tab) => ({
      key: `asset-config-${tab}`,
      title: __rootTc(tab),
      icon: null,
      badge: null,
      isVisible: null,
      // Built here rather than via buildChild/attachSubMeta, so there is no
      // SUBMODULE_META entry to key off — the tabs are facets of one page, so
      // they inherit the parent's one-liner and setup guide.
      description: item.description,
      docLink: item.docLink,
      action: { ...base, query: { ...(base.query || {}), tab } },
    })),
  }
}

/**
 * useAdminModules — the single filtering brain for the admin hub.
 *
 * It takes the enriched module map (admin-module-map.js) and applies the same
 * license / permission / feature-flag gating that the legacy card + container
 * used, but in one reusable place. It exposes:
 *   • categories      — visible categories, each with its visible items
 *   • frequentlyUsed  — flat list of items flagged `frequentlyUsed`
 *   • whatsNew        — flat list of items carrying a `badge` ('new' | 'update')
 *   • filterCategories(term) — search helper across title
 *
 * To surface a NEW admin module on the hub: add it to admin-module-map.js (item
 * + ITEM_META entry). No change is needed here.
 */
export function useAdminModules() {
  const {
    availableModules,
    hasProjectRequesterLicense,
    aiEnabled,
    mspEnabled,
    isSaasApplication,
    license,
  } = useLicenseComputed()
  const { myAllowedModules, enabledGdprCompliance, tenantPrefrences } = usePreferenceComputed()
  const { multiTenantEnabled } = useOrganizationComputed()
  const { enableMsp } = useMspConfigComputed()

  const available = () => availableModules.value || []
  const allowed = () => myAllowedModules.value || []

  // Context handed to a child sub-section's optional `isVisible(ctx)` predicate,
  // so the sidebar only shows sub-sections the page itself would render.
  const childCtx = computed(() => ({
    modules: available(),
    allowed: allowed(),
    hasModule: (...mods) => mods.some((m) => available().indexOf(m) >= 0),
    hasPermission: (perm) => allowed().indexOf(perm) >= 0,
    multiTenant: !!multiTenantEnabled.value,
    msp: !!mspEnabled.value,
    enableMsp: !!enableMsp.value,
    aiEnabled: !!aiEnabled.value,
    gdpr: !!enabledGdprCompliance.value,
    isSaas: !!isSaasApplication.value,
    defaultTenant: !!license.value?.defaultTenant,
    qrCodeSupport: !!tenantPrefrences.value?.qrCodeSupport,
  }))

  // ── item-level visibility (mirrors module-card.vue, both passes) ──────────────
  const isItemVisible = (item) => {
    // pass 1
    const pass1 = (() => {
      if (item.multiTenantEnabled) return multiTenantEnabled.value
      if (item.hasProjectRequesterLicense) {
        return item.hasProjectRequesterLicense(hasProjectRequesterLicense.value)
      }
      if (item.mspEnabled) return mspEnabled.value
      if (item.isModuleAvailable) return item.isModuleAvailable(available())
      if (item.isModuleEnabledForUser) return item.isModuleEnabledForUser(allowed())
      if (item.hasAiLicense) {
        return (
          (available().indexOf(constants.REQUEST) >= 0 ? aiEnabled.value : false) ||
          available().indexOf(constants.AI_TEXT_INTELLIGENCE) >= 0
        )
      }
      if (item.aiEnabled) {
        return available().indexOf(constants.REQUEST) >= 0 ? aiEnabled.value : false
      }
      return true
    })()
    if (!pass1) return false

    // pass 2
    if (item.isModuleEnabledForUser) return item.isModuleEnabledForUser(allowed())
    if (item.aiEnabled) {
      return available().indexOf(constants.REQUEST) >= 0 ? aiEnabled.value : false
    }
    return true
  }

  // ── category-level visibility (mirrors admin-card-list-container.vue) ─────────
  const isCategoryVisible = (category) => {
    const gate = (() => {
      // hideForSaas is honored on categories only — setting it on an item is a no-op.
      if (category.hideForSaas && isSaasApplication.value) return false
      if (category.isModuleAvailable) return category.isModuleAvailable(available())
      if (category.multiTenantEnabled) return multiTenantEnabled.value
      if (category.mspEnabled) return mspEnabled.value
      if (category.hasAiLicense) {
        return (
          (available().indexOf(constants.REQUEST) >= 0 ? aiEnabled.value : false) ||
          available().indexOf(constants.AI_TEXT_INTELLIGENCE) >= 0 ||
          available().indexOf(constants.AI_STUDIO) >= 0
        )
      }
      if (category.aiEnabled) {
        return available().indexOf(constants.REQUEST) >= 0 ? aiEnabled.value : false
      }
      const availableItems = (category.items || []).filter((item) => {
        if (item.isModuleAvailable) return item.isModuleAvailable(available())
        if (item.aiEnabled) {
          return available().indexOf(constants.REQUEST) >= 0 ? aiEnabled.value : false
        }
        return true
      })
      return availableItems.length > 0
    })()
    if (!gate) return false
    if (category.isModuleEnabledForUser) return category.isModuleEnabledForUser(allowed())
    return true
  }

  // Visible categories, each carrying only its visible items.
  const categories = computed(() =>
    moduleList()
      .filter(isCategoryVisible)
      .map((category) => ({
        ...category,
        items: (category.items || []).filter(isItemVisible).map((item) => {
          // Asset Configuration gets its tabs injected at runtime (backend-driven);
          // all other items keep their static ITEM_META children.
          const withChildren = withDynamicChildren(item)
          return {
            ...withChildren,
            // Hide any sub-section the page itself wouldn't render (license/permission/preference).
            children: (withChildren.children || [])
              .filter((child) => !child.isVisible || child.isVisible(childCtx.value))
              // A child may declare `title` as a fn of ctx when its label depends on the
              // license (e.g. "Asset / CMDB Preference"). Resolved here, where ctx exists.
              .map((child) =>
                typeof child.title === 'function'
                  ? { ...child, title: child.title(childCtx.value) }
                  : child
              ),
          }
        }),
      }))
      .filter((category) => category.items.length > 0)
  )

  // Flat list of every visible item (handy for derived sections + search).
  const allItems = computed(() =>
    categories.value.reduce(
      (acc, category) =>
        acc.concat(category.items.map((item) => ({ ...item, _category: category }))),
      []
    )
  )

  const frequentlyUsed = computed(() => allItems.value.filter((item) => item.frequentlyUsed))

  const whatsNew = computed(() => allItems.value.filter((item) => item.badge))

  // Ordered super-groups for the sidebar, each carrying only its visible
  // categories (and each category only its visible items). Empty groups drop out.
  const groupedNav = computed(() => {
    const byKey = categories.value.reduce((acc, category) => {
      acc[category.key] = category
      return acc
    }, {})
    return moduleGroups()
      .map((group) => ({
        ...group,
        categories: group.categories.map((key) => byKey[key]).filter(Boolean),
      }))
      .filter((group) => group.categories.length > 0)
  })

  // Search across visible categories; returns categories whose items match.
  const filterCategories = (term) => {
    const query = (term || '').trim()
    if (!query) return categories.value
    return categories.value
      .map((category) => {
        const items = searchList(category.items, query, ['title'])
        return { ...category, items }
      })
      .filter((category) => category.items.length > 0)
  }

  return {
    categories,
    allItems,
    frequentlyUsed,
    whatsNew,
    groupedNav,
    filterCategories,
  }
}
