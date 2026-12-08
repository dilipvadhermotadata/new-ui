// Semantic-token colour per digital-signature state, for meta-row chips and
// sidebar dots. Mirrors signature-status-icon.vue's own switch so a chip and
// the icon never disagree on a state.
export const signatureStatusColor = () => ({
  approved: 'var(--secondary-green)',
  signed: 'var(--secondary-green)',
  pending: 'var(--secondary-orange)',
  rejected: 'var(--secondary-red)',
  expired: 'var(--neutral-regular)',
})
