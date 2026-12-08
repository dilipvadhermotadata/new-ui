import { colors } from '@/utils/color'

// Same mapping as approval-status-icon.vue, for the split-view tab's hover card.
export function approvalStatusColor(status) {
  switch (status) {
    case 'pending':
    case 'referred_back':
      return colors.orange
    case 'rejected':
      return colors.error
    case 'approved':
    case 'pre_approved':
      return colors.success
    default:
      return colors['neutral-light']
  }
}
