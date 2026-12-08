import { useI18n } from '@/composables/useI18n'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import { updatePropertyGroupApi } from '../asset-api'

/**
 * Saves a property group, then asks the page to re-read the asset: with
 * `['approval']` when the save went to a checker, otherwise with no tab to remount.
 */
export function usePropertyGroupUpdate({ moduleName, resource, onRefresh, onUpdated }) {
  const { tc } = useI18n()
  const customRulesComputed = useCustomRulesComputed()

  const updatePropertyGroup = (data) => {
    const askForApproval = customRulesComputed[`${moduleName()}AskForApproval`]?.value
    const message = askForApproval ? tc('your_request_is_submitted_for_approval') : undefined
    return updatePropertyGroupApi(moduleName(), data, message).then((saved) => {
      const current = resource() || {}
      if (
        askForApproval &&
        current.checkerApprovalStatus &&
        current.checkerApprovalStatus !== 'pre_approved'
      ) {
        onRefresh(['approval'])
      } else {
        onRefresh()
      }
      if (onUpdated) onUpdated(saved)
      return saved
    })
  }

  return { updatePropertyGroup }
}
