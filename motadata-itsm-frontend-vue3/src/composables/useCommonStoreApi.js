import { useFormMethods } from '@/state/form'
import { useTimezoneMethods } from '@/state/timezone'
import Constants from '@/constants'

export function useCommonStoreApi() {
  const formMethods = useFormMethods()
  const { fetchTimezone } = useTimezoneMethods()
  return async function initCommonStoreApi() {
    await Promise.all([formMethods.fetchForm(Constants.USER), fetchTimezone()])
  }
}
