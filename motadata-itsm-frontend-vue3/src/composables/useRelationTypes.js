import { computed, unref } from 'vue'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license'

// Which modules a given record can be related to. Lifted out of
// relation-container.vue so the detail header's own Add Relation dropdown can
// offer the same list without a second, drifting copy of these rules.
//
// Every argument may be a plain value or a ref.
export function useRelationTypes({
  moduleName,
  subModuleName,
  allowedModules,
  excludedModules,
} = {}) {
  const { t, tc } = useI18n()
  const { availableModules } = useLicenseComputed()

  const allAvailableTypes = computed(() => {
    const module = unref(moduleName)
    const subModule = unref(subModuleName)
    return [
      {
        moduleName: constants.REQUEST,
        title: tc('incident'),
        isModuleAvailable: (m) => m.includes(constants.REQUEST),
      },
      {
        moduleName: constants.SERVICE_CATALOG,
        title: `${t('request_service')}`,
        isModuleAvailable: (m) => m.includes(constants.SERVICE_CATALOG),
      },
      {
        moduleName: constants.PROBLEM,
        title: tc('problem'),
        isModuleAvailable: (m) => m.includes(constants.PROBLEM),
      },
      {
        moduleName: constants.CHANGE,
        title: tc('change'),
        isModuleAvailable: (m) => m.includes(constants.CHANGE),
      },
      ...(module !== constants.PROJECT
        ? [
            {
              moduleName: constants.RELEASE,
              title: tc('release'),
              isModuleAvailable: (m) => m.includes(constants.RELEASE),
            },
          ]
        : []),
      ...(module !== constants.ASSET
        ? [
            {
              moduleName: constants.ASSET,
              title: tc('asset'),
              isModuleAvailable: (m) => m.includes(constants.ASSET),
            },
          ]
        : [
            {
              moduleName: constants.CONTRACT,
              title: tc('contract'),
              isModuleAvailable: (m) => m.includes(constants.CONTRACT),
            },
          ]),
      ...(module !== constants.CMDB
        ? [
            {
              moduleName: constants.CMDB,
              title: tc('ci'),
              isModuleAvailable: (m) => m.includes(constants.CMDB),
            },
          ]
        : []),
      ...(module === constants.REQUEST || module === constants.PURCHASE
        ? [
            {
              moduleName: constants.CONTRACT,
              title: tc('contract'),
              isModuleAvailable: (m) => m.includes(constants.CONTRACT),
            },
          ]
        : []),
      { moduleName: constants.KNOWLEDGE, title: tc('knowledge') },
      ...(module === constants.REQUEST
        ? [{ moduleName: 'merged', title: `${t('merged_request')}` }]
        : []),
      ...(module === constants.REQUEST ||
      subModule === constants.ASSET_HARDWARE ||
      subModule === constants.ASSET_SOFTWARE ||
      subModule === constants.ASSET_NON_IT ||
      module === constants.PROJECT ||
      module === constants.CONTRACT
        ? [
            {
              moduleName: constants.PURCHASE,
              title: tc('purchase'),
              isModuleAvailable: (m) => m.includes(constants.PURCHASE),
            },
          ]
        : []),
      ...(module !== constants.RELEASE &&
      module !== constants.CONTRACT &&
      module !== constants.PROJECT
        ? [
            {
              moduleName: constants.PROJECT,
              title: tc('project'),
              isModuleAvailable: (m) => m.includes(constants.PROJECT),
            },
          ]
        : []),
    ]
  })

  // Narrowed by the source module's own rules, then by licence.
  const allTypes = computed(() => {
    const module = unref(moduleName)
    const subModule = unref(subModuleName)
    let types = allAvailableTypes.value

    if (module === constants.CONTRACT) {
      types = types.filter((t) =>
        [constants.REQUEST, constants.ASSET, constants.PURCHASE].includes(t.moduleName)
      )
    }
    if (module === constants.PURCHASE) {
      types = types.filter((t) =>
        [constants.REQUEST, constants.ASSET, constants.CONTRACT, constants.PROJECT].includes(
          t.moduleName
        )
      )
    }
    if (module === constants.ASSET && subModule === constants.ASSET_CONSUMABLE) {
      types = types.filter((t) => t.moduleName === constants.CONTRACT)
    }
    return types.filter((t) =>
      t.isModuleAvailable ? t.isModuleAvailable(availableModules.value || []) : true
    )
  })

  // Consumer-level allow/exclude lists, applied on top.
  const types = computed(() => {
    const allow = unref(allowedModules) || []
    const exclude = unref(excludedModules) || []
    let result = allTypes.value
    if (allow.length) result = result.filter((t) => allow.includes(t.moduleName))
    if (exclude.length) result = result.filter((t) => !exclude.includes(t.moduleName))
    return result
  })

  // 'merged' is a view of existing relations, not something you can add; and
  // service catalog is created through its own flow rather than linked.
  const addRelationOptions = computed(() =>
    types.value
      .filter((o) => o.moduleName !== constants.SERVICE_CATALOG && o.moduleName !== 'merged')
      .map((o) => ({
        text: o.moduleName === constants.REQUEST ? tc('request') : o.title,
        value: o.moduleName,
        key: o.moduleName,
      }))
  )

  // Creating and relating in one step only makes sense for modules that own a
  // create form here; knowledge/contract/project are linked, not authored, and
  // a purchase cannot originate another record.
  const createRelationOptions = computed(() => {
    if (unref(moduleName) === constants.PURCHASE) return []
    return types.value
      .filter(
        (t) =>
          ![constants.KNOWLEDGE, constants.CONTRACT, constants.PROJECT, 'merged'].includes(
            t.moduleName
          )
      )
      .map((o) => ({
        text: o.moduleName === constants.REQUEST ? tc('request') : o.title,
        value: o.moduleName,
        key: o.moduleName,
      }))
  })

  return { types, allTypes, addRelationOptions, createRelationOptions }
}
