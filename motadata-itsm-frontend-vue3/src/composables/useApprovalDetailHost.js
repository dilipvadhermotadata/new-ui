import { provide, inject } from 'vue'

const APPROVAL_DETAIL_HOST = Symbol('approvalDetailHost')

// The approval screen embeds the record's own detail view. Inside it the record's
// prev/next, copy-link and pin/unpin do not apply; saved pins still show read-only.
export function provideApprovalDetailHost() {
  provide(APPROVAL_DETAIL_HOST, true)
}

export function useIsApprovalDetailHost() {
  return inject(APPROVAL_DETAIL_HOST, false)
}
