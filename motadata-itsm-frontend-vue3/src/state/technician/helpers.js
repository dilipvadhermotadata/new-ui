import { storeToRefs } from 'pinia'
import { useTechnicianStore } from './technicianStore'

export const useTechnicianComputed = () => {
  const store = useTechnicianStore()
  const { users, total, technicianOptions, technician } = storeToRefs(store)
  return {
    users,
    total,
    technicianOptions,
    technician,
  }
}

export const useTechnicianMethods = () => {
  const store = useTechnicianStore()
  return {
    fetchTechnicians: store.fetch,
    destroyTechnicians: store.destroy,
    initTechnicians: store.init,
  }
}

export { useTechnicianStore }
