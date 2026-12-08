import { storeToRefs } from 'pinia'
import { useTimezoneStore } from './timezoneStore'

export const useTimezoneComputed = () => {
  const store = useTimezoneStore()
  const { timezoneOptions } = storeToRefs(store)
  return {
    timezoneOptions,
  }
}

export const useTimezoneMethods = () => {
  const store = useTimezoneStore()
  return {
    fetchTimezone: store.fetch,
    initTimezone: store.init,
    destroyTimezone: store.destroy,
  }
}

export { useTimezoneStore }
