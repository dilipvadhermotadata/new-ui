import { describe, it, expect } from 'vitest'
import { signatureStatusColor } from '../signature-status-color'
import { purchaseSignatureStatusColor } from '@/modules/purchase/helpers/options-map'
import { contractSignatureStatusColor } from '@/modules/contracts/helpers/options-map'

describe('signatureStatusColor', () => {
  it('maps every signature state to a semantic token, never a literal colour', () => {
    const map = signatureStatusColor()
    expect(map).toEqual({
      approved: 'var(--secondary-green)',
      signed: 'var(--secondary-green)',
      pending: 'var(--secondary-orange)',
      rejected: 'var(--secondary-red)',
      expired: 'var(--neutral-regular)',
    })
  })

  it('hands back a fresh object, so a caller cannot mutate the shared map', () => {
    signatureStatusColor().pending = 'red'
    expect(signatureStatusColor().pending).toBe('var(--secondary-orange)')
  })

  // Purchase and contract re-export the one map: the same state must not render
  // in two colours across the two detail pages.
  it('is the single source both purchase and contract re-export', () => {
    expect(purchaseSignatureStatusColor).toBe(signatureStatusColor)
    expect(contractSignatureStatusColor).toBe(signatureStatusColor)
  })
})
