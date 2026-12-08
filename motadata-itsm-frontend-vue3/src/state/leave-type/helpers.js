import { storeToRefs } from 'pinia'
import { useLeaveTypeStore } from './leaveTypeStore'

export const useLeaveTypeComputed = () => {
  const store = useLeaveTypeStore()
  const { leaveTypes, leaveTypeOptions, isLeaveTypeLoaded } = storeToRefs(store)

  return {
    leaveTypes,
    leaveTypeOptions,
    isLeaveTypeLoaded,
  }
}

export const useLeaveTypeMethods = () => {
  const store = useLeaveTypeStore()
  return {
    fetchLeaveTypes: store.fetch,
    destroyLeaveTypes: store.destroy,
  }
}

export { useLeaveTypeStore }
