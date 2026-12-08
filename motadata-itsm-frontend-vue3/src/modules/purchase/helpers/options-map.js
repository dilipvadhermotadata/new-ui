// Semantic-token colors for the meta row / sidebar dots, mirroring
// patch/helpers/options-map.js. Shared between primary-row-v2.vue and
// usePurchaseFields.js so the header strip and the sidebar can't render the
// same status in two different colors.
//
// Values mirror approval-status-icon.vue's own switch — that component draws
// the same states as tags elsewhere on the page.
export const purchaseApprovalStatusColor = () => ({
  approved: 'var(--secondary-green)',
  pre_approved: 'var(--secondary-green)',
  pending: 'var(--secondary-orange)',
  referred_back: 'var(--secondary-orange)',
  rejected: 'var(--secondary-red)',
  ignored: 'var(--neutral-regular)',
})

export { signatureStatusColor as purchaseSignatureStatusColor } from '@/components/signature/signature-status-color'
