import { storeToRefs } from 'pinia'
import { usePageStore } from './pageStore'
import Constants from '@constants'

const modules = [
  Constants.REQUEST,
  Constants.PROBLEM,
  Constants.CHANGE,
  Constants.RELEASE,
  Constants.TASK,
  Constants.REQUESTER,
  Constants.TECHNICIAN,
  Constants.KNOWLEDGE,
  'dashboard',
  Constants.ASSET_HARDWARE,
  Constants.ASSET_SOFTWARE,
  Constants.ASSET_NON_IT,
  Constants.ASSET_CONSUMABLE,
  Constants.CMDB,
  Constants.ASSET_MOVEMENT,
  Constants.CONTRACT,
  Constants.PURCHASE,
  Constants.USER_SURVEY,
  Constants.PROJECT,
  Constants.PATCH,
  Constants.PATCH_COMPUTERS,
  Constants.PACKAGES_COMPUTERS,
  Constants.PATCH_REMOTE_DEPLOYMENT,
  Constants.PACKAGES_REMOTE_DEPLOYMENT,
  Constants.REGISTRY_REMOTE_DEPLOYMENT,
  Constants.AI_AGENT,
  Constants.AI_TEAM,
  Constants.AI_KNOWLEDGE_SET_FOLDER,
  Constants.AI_KNOWLEDGE_SET,
  Constants.CVE,
  Constants.VULN_ENDPOINT_SCOPE,
  Constants.VULN_PATCH_CVE_VIEW,
  Constants.DIGITAL_SIGNATURE,
  Constants.AGENT,
  Constants.REPORT,
]

// Composable for Page computed properties
export const usePageComputed = () => {
  const store = usePageStore()
  const { pages } = storeToRefs(store)

  const computed = { pages }
  modules.forEach((moduleName) => {
    // const prefix = moduleName.replace(/_/g, ''); // e.g., asset_hardware -> assethardware
    computed[`${moduleName}Loading`] = () => store.getPageProperty(moduleName, 'loading')
    computed[`${moduleName}Searches`] = () => store.getPageProperty(moduleName, 'searches')
    computed[`${moduleName}SelectedSearch`] = () =>
      store.getPageProperty(moduleName, 'selectedSearch')
    computed[`${moduleName}SearchCriterias`] = () =>
      store.getPageProperty(moduleName, 'searchCriterias')
    computed[`${moduleName}SearchDirty`] = () => store.getPageProperty(moduleName, 'searchDirty')
    computed[`${moduleName}PageData`] = () => store.getPageProperty(moduleName, 'pageData')
    computed[`${moduleName}ListFilters`] = () => store.getPageProperty(moduleName, 'listFilters')
    computed[`${moduleName}NextItemId`] = (itemId) => store.getNextItemId(moduleName, itemId)
    computed[`${moduleName}PreviousItemId`] = (itemId) =>
      store.getPreviousItemId(moduleName, itemId)
  })

  return computed
}

// Composable for Page methods
export const usePageMethods = () => {
  const store = usePageStore()

  const methods = {
    fetchPage: store.fetch,
    selectPageSearch: store.selectSearch,
    addPageSearch: store.addSearch,
    updatePageSearch: store.updateSearch,
    removePageSearch: store.removeSearch,
    updatePageSearchCriterias: store.updateSearchCriterias,
    setPageListIds: store.setListIds,
    setPageData: store.setPageData,
    setPageListFilters: store.setListFilters,
    setPageDirty: store.setDirty,
    destroyPage: store.destroy,
    destroyAllPages: store.destroyAll,
  }

  // Add module-specific methods to match Vue 2 pattern
  modules.forEach((moduleName) => {
    // const prefix = moduleName.replace(/_/g, '');
    // const capitalizedPrefix = prefix.charAt(0).toUpperCase() + prefix.slice(1);

    // Module-specific fetch methods
    methods[`fetch${moduleName}Page`] = (params) => store.fetch(moduleName, params)

    // Module-specific search methods (matching Vue 2 pattern)
    methods[`${moduleName}SetSearches`] = (searches) => store.setSearches(moduleName, searches)
    methods[`${moduleName}SelectSearch`] = (search) => store.selectSearch(moduleName, search)
    methods[`${moduleName}AddSearch`] = (search) => store.addSearch(moduleName, search)
    methods[`${moduleName}UpdateSearch`] = (search) => store.updateSearch(moduleName, search)
    methods[`${moduleName}RemoveSearch`] = (searchId) => store.removeSearch(moduleName, searchId)
    methods[`${moduleName}UpdateSearchCriterias`] = (criterias) =>
      store.updateSearchCriterias(moduleName, criterias)
    methods[`${moduleName}PageReset`] = () => store.reset(moduleName)
    methods[`${moduleName}SetListIds`] = (ids) => store.setListIds(moduleName, ids)
    methods[`${moduleName}SetSearchDirty`] = (isDirty) => store.setDirty(moduleName, isDirty)
    methods[`${moduleName}SetPageData`] = (data) => store.setPageData(moduleName, data)
    methods[`${moduleName}SetListFilters`] = (filters) => store.setListFilters(moduleName, filters)
  })

  return methods
}

export { usePageStore }
