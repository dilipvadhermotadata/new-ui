import { storeToRefs } from 'pinia'
import { useDepartmentStore, useDepartmentConfigStore } from './departmentStore'

export const useDepartmentComputed = () => {
  const store = useDepartmentStore()
  const { departments, departmentOptions } = storeToRefs(store)
  return {
    departments,
    departmentOptions,
  }
}

export const useDepartmentMethods = () => {
  const store = useDepartmentStore()
  return {
    fetchDepartments: store.fetch,
    initDepartments: store.init,
    destroyDepartments: store.destroy,
  }
}

export const useDepartmentConfigComputed = () => {
  const store = useDepartmentConfigStore()
  const {
    departmentConfig,
    allowedRequestLeafNode,
    allowedProblemLeafNode,
    allowedChangeLeafNode,
    allowedReleaseLeafNode,
    reportHierarchy,
  } = storeToRefs(store)

  return {
    departmentConfig,
    requestOnlyLeafNodeSelectable: allowedRequestLeafNode,
    problemOnlyLeafNodeSelectable: allowedProblemLeafNode,
    changeOnlyLeafNodeSelectable: allowedChangeLeafNode,
    releaseOnlyLeafNodeSelectable: allowedReleaseLeafNode,
    reportHierarchy,
  }
}

export const useDepartmentConfigMethods = () => {
  const store = useDepartmentConfigStore()
  return {
    fetchDepartmentConfig: store.fetchConfig,
    initDepartmentConfig: store.init,
    destroyDepartmentConfig: store.destroy,
  }
}

export { useDepartmentStore, useDepartmentConfigStore }
