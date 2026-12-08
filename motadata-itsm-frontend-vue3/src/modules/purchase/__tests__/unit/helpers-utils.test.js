import { describe, it, expect } from 'vitest'
import {
  calculateTax,
  isValidNumberForInput,
  getValidNumber,
  isValidPercentage,
  getValidPercentage,
  calculateTotal,
  valueFormatter,
  priceChecker,
  percentageChecker,
  qtyChecker,
  getVendorFromId,
  getTotalAmount,
} from '../../helpers/utils'

describe('calculateTax', () => {
  it('calculates correct tax amount', () => {
    expect(calculateTax(100, 10)).toBe(10)
    expect(calculateTax(200, 15)).toBe(30)
  })

  it('handles zero percentage', () => {
    expect(calculateTax(100, 0)).toBe(0)
  })

  it('handles decimal values', () => {
    expect(calculateTax(100, 7.5)).toBe(7.5)
  })
})

describe('isValidNumberForInput', () => {
  it('accepts valid numbers', () => {
    expect(isValidNumberForInput('123')).toBe(true)
    expect(isValidNumberForInput('12.5')).toBe(true)
    expect(isValidNumberForInput('0')).toBe(true)
    expect(isValidNumberForInput('-5')).toBe(true)
    expect(isValidNumberForInput('-5.5')).toBe(true)
  })

  it('rejects invalid inputs', () => {
    expect(isValidNumberForInput('abc')).toBe(false)
    expect(isValidNumberForInput('')).toBe(false)
    expect(isValidNumberForInput('12.3.4')).toBe(false)
  })
})

describe('getValidNumber', () => {
  it('returns value for valid numbers', () => {
    expect(getValidNumber('123')).toBe('123')
    expect(getValidNumber('12.5')).toBe('12.5')
  })

  it('returns 0 for invalid', () => {
    expect(getValidNumber('abc')).toBe(0)
    expect(getValidNumber('-5')).toBe(0) // regex doesn't allow negative
    expect(getValidNumber('')).toBe(0)
  })
})

describe('isValidPercentage', () => {
  it('accepts valid percentages 0-100', () => {
    expect(isValidPercentage('0')).toBe(true)
    expect(isValidPercentage('50')).toBe(true)
    expect(isValidPercentage('100')).toBe(true)
    expect(isValidPercentage('99.9')).toBe(true)
  })

  it('rejects invalid percentages', () => {
    expect(isValidPercentage('101')).toBe(false)
    expect(isValidPercentage('-1')).toBe(false)
    expect(isValidPercentage('abc')).toBe(false)
  })
})

describe('getValidPercentage', () => {
  it('returns value for valid percentage', () => {
    expect(getValidPercentage('50')).toBe('50')
  })

  it('returns 0 for invalid', () => {
    expect(getValidPercentage('150')).toBe(0)
    expect(getValidPercentage('abc')).toBe(0)
  })
})

describe('valueFormatter', () => {
  it('removes leading zeros from non-zero numbers', () => {
    expect(valueFormatter('0123')).toBe('123')
    expect(valueFormatter('007')).toBe('7')
  })

  it('returns 0 for all-zero strings', () => {
    expect(valueFormatter('000')).toBe(0)
    expect(valueFormatter('0')).toBe(0)
  })

  it('returns value as-is for normal values', () => {
    expect(valueFormatter('123')).toBe('123')
    expect(valueFormatter(42)).toBe(42)
  })
})

describe('priceChecker', () => {
  it('returns formatted value for valid price', () => {
    expect(priceChecker('100')).toBe('100')
    expect(priceChecker('0100')).toBe('100')
  })

  it('returns 0 for invalid price', () => {
    expect(priceChecker('abc')).toBe(0)
  })

  it('passes through negative numbers (valid for isValidNumberForInput)', () => {
    expect(priceChecker('-5')).toBe('-5')
  })
})

describe('percentageChecker', () => {
  it('returns formatted value for valid percentage', () => {
    expect(percentageChecker('50')).toBe('50')
  })

  it('returns empty string for empty input', () => {
    expect(percentageChecker('')).toBe('')
  })

  it('returns 0 for invalid percentage', () => {
    expect(percentageChecker('150')).toBe(0)
    expect(percentageChecker('abc')).toBe(0)
  })
})

describe('qtyChecker', () => {
  it('returns parsed integer for valid quantity', () => {
    expect(qtyChecker('5')).toBe(5)
    expect(qtyChecker('10')).toBe(10)
  })

  it('returns 0 for empty or NaN', () => {
    expect(qtyChecker('')).toBe(0)
    expect(qtyChecker('abc')).toBe(0)
  })

  it('returns 1 when zero is not allowed', () => {
    expect(qtyChecker('0')).toBe(1)
    expect(qtyChecker(0)).toBe(1)
  })

  it('returns 0 when zero is allowed', () => {
    expect(qtyChecker('0', true)).toBe(0)
    expect(qtyChecker(0, true)).toBe(0)
  })
})

describe('getVendorFromId', () => {
  const vendors = [
    { id: 1, name: 'Vendor A' },
    { id: 2, name: 'Vendor B' },
  ]

  it('finds vendor by id', () => {
    expect(getVendorFromId(vendors, 1)).toEqual({ id: 1, name: 'Vendor A' })
  })

  it('returns undefined when not found', () => {
    expect(getVendorFromId(vendors, 99)).toBeUndefined()
  })
})

describe('getTotalAmount', () => {
  it('calculates price * qty + tax', () => {
    // price=100, qty=2, taxRate=10 => 200 + 20 = 220
    expect(getTotalAmount(100, 2, 10)).toBe(220)
  })

  it('handles zero tax rate', () => {
    expect(getTotalAmount(50, 3, 0)).toBe(150)
  })
})

describe('calculateTotal', () => {
  it('calculates subTotal, discount, totalNet, totalCost', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }, { totalAmount: 200 }],
      discount: '10',
      shippingCost: '25',
      fieldValueDetails: {},
    }
    const result = calculateTotal(purchaseOrder)
    expect(result.subTotal).toBe(300)
    expect(result.discountAmount).toBe(30) // 10% of 300
    expect(result.totalNet).toBe(270) // 300 - 30
    expect(result.totalCost).toBe(295) // 270 + 25
  })

  it('handles empty item list', () => {
    const purchaseOrder = {
      itemList: [],
      discount: '0',
      shippingCost: '0',
      fieldValueDetails: {},
    }
    const result = calculateTotal(purchaseOrder)
    expect(result.subTotal).toBe(0)
    expect(result.totalCost).toBe(0)
  })

  it('handles custom fields with add operation', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }],
      discount: '0',
      shippingCost: '0',
      fieldValueDetails: { 999: 50 },
    }
    const customFields = [
      {
        id: 999,
        percentageField: false,
        attributes: { operation: 'add' },
      },
    ]
    const result = calculateTotal(purchaseOrder, customFields)
    expect(result.totalCost).toBe(150) // 100 + 50
  })

  it('handles custom fields with subtract operation', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }],
      discount: '0',
      shippingCost: '0',
      fieldValueDetails: { 999: 20 },
    }
    const customFields = [
      {
        id: 999,
        percentageField: false,
        attributes: { operation: 'subtract' },
      },
    ]
    const result = calculateTotal(purchaseOrder, customFields)
    expect(result.totalCost).toBe(80) // 100 - 20
  })

  it('handles percentage custom fields', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 200 }],
      discount: '0',
      shippingCost: '0',
      fieldValueDetails: { 999: 10 },
    }
    const customFields = [
      {
        id: 999,
        percentageField: true,
        attributes: { operation: 'add', countOnNetValueWithShipping: 'false' },
      },
    ]
    const result = calculateTotal(purchaseOrder, customFields)
    // totalNet = 200, 10% of 200 = 20, totalCost = 200 + 20 = 220
    expect(result.totalCost).toBe(220)
  })
})

describe('calculateTotal — custom field amounts and invalid inputs', () => {
  const order = (overrides = {}) => ({
    itemList: [{ totalAmount: 100 }],
    fieldValueDetails: {},
    ...overrides,
  })

  const field = (overrides = {}) => ({
    id: 7,
    defaultValue: 5,
    percentageField: false,
    attributes: {},
    ...overrides,
  })

  it('treats an invalid discount as zero', () => {
    const result = calculateTotal(order({ discount: 'not-a-number' }))
    expect(result.discountAmount).toBe(0)
    expect(result.totalNet).toBe(100)
  })

  it('treats an out-of-range discount as zero', () => {
    const result = calculateTotal(order({ discount: 150 }))
    expect(result.discountAmount).toBe(0)
    expect(result.totalNet).toBe(100)
  })

  it('applies a valid discount', () => {
    const result = calculateTotal(order({ discount: 10 }))
    expect(result.discountAmount).toBe(10)
    expect(result.totalNet).toBe(90)
    expect(result.totalCost).toBe(90)
  })

  it('treats an invalid shipping cost as zero', () => {
    const result = calculateTotal(order({ shippingCost: 'free' }))
    expect(result.totalCost).toBe(100)
  })

  it('adds a valid shipping cost', () => {
    const result = calculateTotal(order({ shippingCost: 25 }))
    expect(result.totalCost).toBe(125)
    expect(result.netPlusShippingAmount).toBe(125)
  })

  it('handles an order whose items total zero', () => {
    const result = calculateTotal({ itemList: [{ totalAmount: 0 }], fieldValueDetails: {} })
    expect(result.subTotal).toBe(0)
    expect(result.totalNet).toBe(0)
    expect(result.totalCost).toBe(0)
  })

  it('uses the entered field value when one is present', () => {
    const result = calculateTotal(order({ fieldValueDetails: { 7: 20 } }), [field()])
    expect(result['7Amount']).toBe(20)
    expect(result.totalCost).toBe(120)
  })

  it('uses an entered field value of zero rather than the default', () => {
    const result = calculateTotal(order({ fieldValueDetails: { 7: 0 } }), [field()])
    expect(result['7Amount']).toBe(0)
    expect(result.totalCost).toBe(100)
  })

  it('treats an invalid entered field value as zero', () => {
    const result = calculateTotal(order({ fieldValueDetails: { 7: 'abc' } }), [field()])
    expect(result['7Amount']).toBe(0)
  })

  it('falls back to the field default when nothing was entered', () => {
    const result = calculateTotal(order(), [field({ defaultValue: 15 })])
    expect(result['7Amount']).toBe(15)
    expect(result.totalCost).toBe(115)
  })

  it('treats an invalid field default as zero', () => {
    const result = calculateTotal(order(), [field({ defaultValue: 'n/a' })])
    expect(result['7Amount']).toBe(0)
    expect(result.totalCost).toBe(100)
  })

  it('contributes nothing when the field default is the sentinel MIN_VALUE', () => {
    const result = calculateTotal(order(), [field({ defaultValue: Number.MIN_VALUE })])
    expect(result['7Amount']).toBe(0)
    expect(result.totalCost).toBe(100)
  })

  it('subtracts a field configured with the subtract operation', () => {
    const result = calculateTotal(order({ fieldValueDetails: { 7: 30 } }), [
      field({ attributes: { operation: 'subtract' } }),
    ])
    expect(result.totalCost).toBe(70)
  })

  it('applies a percentage field against the net total', () => {
    const result = calculateTotal(order({ shippingCost: 50, fieldValueDetails: { 7: 10 } }), [
      field({ percentageField: true }),
    ])
    // 10% of the 100 net, added to the 150 net-plus-shipping
    expect(result['7Amount']).toBe(10)
    expect(result.totalCost).toBe(160)
  })

  it('applies a percentage field against net plus shipping when configured', () => {
    const result = calculateTotal(order({ shippingCost: 50, fieldValueDetails: { 7: 10 } }), [
      field({
        percentageField: true,
        attributes: { countOnNetValueWithShipping: 'true' },
      }),
    ])
    // 10% of the 150 net-plus-shipping
    expect(result['7Amount']).toBe(15)
    expect(result.totalCost).toBe(165)
  })

  it('combines several custom fields in order', () => {
    const result = calculateTotal(order({ fieldValueDetails: { 7: 20, 8: 5 } }), [
      field({ id: 7 }),
      field({ id: 8, attributes: { operation: 'subtract' } }),
    ])
    expect(result['7Amount']).toBe(20)
    expect(result['8Amount']).toBe(5)
    expect(result.totalCost).toBe(115)
  })
})
