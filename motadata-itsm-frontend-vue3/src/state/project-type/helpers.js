import { storeToRefs } from 'pinia'
import { useProjectTypeStore } from './projectTypeStore'

export const useProjectTypeComputed = () => {
  const store = useProjectTypeStore()
  const { projectTypes, projectTypeOptions, isProjectTypeLoadedOption } = storeToRefs(store)
  return {
    projectTypes,
    projectTypeOptions,
    isProjectTypeLoadedOption,
  }
}

export const useProjectTypeMethods = () => {
  const store = useProjectTypeStore()
  return {
    fetchProjectTypes: store.fetch,
    destroyProjectTypes: store.destroy,
  }
}

export { useProjectTypeStore }
