import { storeToRefs } from 'pinia'
import { useDeploymentPolicyStore } from './deploymentPolicyStore'

export const useDeploymentPolicyComputed = () => {
  const store = useDeploymentPolicyStore()
  const { options, isLoaded } = storeToRefs(store)
  return {
    deploymentPolicyOptions: options,
    isDeploymentPolicyLoaded: isLoaded,
  }
}

export const useDeploymentPolicyMethods = () => {
  const store = useDeploymentPolicyStore()
  return {
    fetchDeploymentPolicies: store.fetch,
    destroyDeploymentPolicies: store.destroy,
  }
}

export { useDeploymentPolicyStore }
