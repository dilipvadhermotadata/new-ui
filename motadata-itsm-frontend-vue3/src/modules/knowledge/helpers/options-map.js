// Shared by primary-row-v2.vue and useKnowledgeFields.js so the meta strip and
// sidebar can't render one status in two colors.

export const kbStatusColor = () => ({
  draft: 'var(--neutral-regular)',
  published: 'var(--secondary-green)',
  expired: 'var(--secondary-red)',
})

// Mirrors approval-status-icon.vue's switch so the meta row agrees with the
// icon it sits next to.
export const kbApprovalStatusColor = () => ({
  pending: 'var(--secondary-orange)',
  referred_back: 'var(--secondary-orange)',
  ignored: 'var(--neutral-light)',
  rejected: 'var(--secondary-red)',
  approved: 'var(--secondary-green)',
  pre_approved: 'var(--secondary-green)',
})
