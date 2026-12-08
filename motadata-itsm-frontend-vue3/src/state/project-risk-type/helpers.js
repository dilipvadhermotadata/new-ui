import { storeToRefs } from 'pinia'
import { useProjectRiskTypeStore } from './projectRiskTypeStore'

export const useProjectRiskTypeComputed = () => {
  const store = useProjectRiskTypeStore()
  const { projectRiskTypes, projectRiskTypeOptions, isProjectRiskTypeLoadedOption } =
    storeToRefs(store)
  return {
    projectRiskTypes,
    projectRiskTypeOptions,
    isProjectRiskTypeLoadedOption,
  }
}

export const useProjectRiskTypeMethods = () => {
  const store = useProjectRiskTypeStore()
  return {
    fetchProjectRiskTypes: store.fetch,
    destroyProjectRiskTypes: store.destroy,
  }
}

export { useProjectRiskTypeStore }
