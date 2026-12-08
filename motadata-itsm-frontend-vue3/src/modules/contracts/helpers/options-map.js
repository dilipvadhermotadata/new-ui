// Semantic-token colours for the meta row / sidebar dots, shared between
// primary-row-v2.vue and useContractFields.js so the header strip and the
// sidebar can't render the same status in two different colours.
//
// Values mirror the legacy system-tags-row.vue switch (orange / success /
// neutral / error) so the port keeps the colours users already know.
export const contractStatusColor = () => ({
  not_started: 'var(--secondary-orange)',
  active: 'var(--secondary-green)',
  expired: 'var(--neutral-regular)',
  cancelled: 'var(--secondary-red)',
})

export { signatureStatusColor as contractSignatureStatusColor } from '@/components/signature/signature-status-color'
