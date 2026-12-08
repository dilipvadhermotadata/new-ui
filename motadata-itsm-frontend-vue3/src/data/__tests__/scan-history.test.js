import { describe, it, expect } from 'vitest'
import { transformScanHistory } from '@data/scan-history'

describe('scan-history.js', () => {
  it('maps all fields correctly', () => {
    const result = transformScanHistory({
      id: 1,
      auditString: 'Scan completed',
      links: [{ href: '/scan' }],
      createdTime: 1000,
      createdById: 10,
    })
    expect(result).toEqual({
      id: 1,
      text: 'Scan completed',
      links: [{ href: '/scan' }],
      createdAt: 1000,
      owner: 10,
    })
  })

  it('defaults links to empty array', () => {
    expect(transformScanHistory({}).links).toEqual([])
  })
})
