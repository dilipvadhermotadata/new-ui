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
} from '../utils'

describe('calculateTax', () => {
  it('calculates correct tax amount', () => {
    expect(calculateTax(100, 10)).toBe(10)
    expect(calculateTax(200, 15)).toBe(30)
  })

  it('handles zero percentage', () => {
    expect(calculateTax(100, 0)).toBe(0)
  })

  it('handles decimal tax percentage', () => {
    expect(calculateTax(100, 7.5)).toBe(7.5)
  })

  it('rounds to 2 decimal places', () => {
    expect(calculateTax(100, 33.333)).toBe(33.33)
  })

  it('handles zero total', () => {
    expect(calculateTax(0, 10)).toBe(0)
  })
})

describe('isValidNumberForInput', () => {
  it('accepts valid positive integers', () => {
    expect(isValidNumberForInput('123')).toBe(true)
    expect(isValidNumberForInput('0')).toBe(true)
  })

  it('accepts valid decimal numbers', () => {
    expect(isValidNumberForInput('12.5')).toBe(true)
    expect(isValidNumberForInput('0.99')).toBe(true)
  })

  it('accepts valid negative numbers', () => {
    expect(isValidNumberForInput('-5')).toBe(true)
    expect(isValidNumberForInput('-5.5')).toBe(true)
  })

  it('rejects alphabetic strings', () => {
    expect(isValidNumberForInput('abc')).toBe(false)
  })

  it('rejects empty string', () => {
    expect(isValidNumberForInput('')).toBe(false)
  })

  it('rejects multiple decimal points', () => {
    expect(isValidNumberForInput('12.3.4')).toBe(false)
  })
})

describe('getValidNumber', () => {
  it('returns value for valid positive integers', () => {
    expect(getValidNumber('123')).toBe('123')
  })

  it('returns value for valid decimal numbers', () => {
    expect(getValidNumber('12.5')).toBe('12.5')
  })

  it('returns 0 for alphabetic strings', () => {
    expect(getValidNumber('abc')).toBe(0)
  })

  it('returns 0 for negative numbers (regex requires positive)', () => {
    expect(getValidNumber('-5')).toBe(0)
  })

  it('returns 0 for empty string', () => {
    expect(getValidNumber('')).toBe(0)
  })

  it('returns 0 for value starting with letter', () => {
    expect(getValidNumber('x10')).toBe(0)
  })
})

describe('isValidPercentage', () => {
  it('accepts 0', () => {
    expect(isValidPercentage('0')).toBe(true)
  })

  it('accepts values between 0 and 100', () => {
    expect(isValidPercentage('50')).toBe(true)
    expect(isValidPercentage('99.9')).toBe(true)
  })

  it('accepts 100', () => {
    expect(isValidPercentage('100')).toBe(true)
  })

  it('rejects values greater than 100', () => {
    expect(isValidPercentage('101')).toBe(false)
    expect(isValidPercentage('200')).toBe(false)
  })

  it('rejects negative values', () => {
    expect(isValidPercentage('-1')).toBe(false)
  })

  it('rejects non-numeric strings', () => {
    expect(isValidPercentage('abc')).toBe(false)
  })
})

describe('getValidPercentage', () => {
  it('returns value for valid percentage', () => {
    expect(getValidPercentage('50')).toBe('50')
    expect(getValidPercentage('100')).toBe('100')
  })

  it('returns 0 for invalid percentage', () => {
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

  it('returns normal value unchanged', () => {
    expect(valueFormatter('123')).toBe('123')
    expect(valueFormatter(42)).toBe(42)
  })

  it('returns string starting with non-zero unchanged', () => {
    expect(valueFormatter('99')).toBe('99')
  })
})

describe('priceChecker', () => {
  it('returns formatted value for valid price', () => {
    expect(priceChecker('100')).toBe('100')
  })

  it('removes leading zeros', () => {
    expect(priceChecker('0100')).toBe('100')
  })

  it('returns 0 for non-numeric input', () => {
    expect(priceChecker('abc')).toBe(0)
  })

  it('passes through valid negative numbers', () => {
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

  it('returns 0 for percentage > 100', () => {
    expect(percentageChecker('150')).toBe(0)
  })

  it('returns 0 for non-numeric input', () => {
    expect(percentageChecker('abc')).toBe(0)
  })

  it('returns 0 for negative percentage', () => {
    expect(percentageChecker('-10')).toBe(0)
  })
})

describe('qtyChecker', () => {
  it('returns parsed integer for valid quantity', () => {
    expect(qtyChecker('5')).toBe(5)
    expect(qtyChecker('10')).toBe(10)
  })

  it('returns 0 for empty string', () => {
    expect(qtyChecker('')).toBe(0)
  })

  it('returns 0 for NaN value', () => {
    expect(qtyChecker('abc')).toBe(0)
  })

  it('returns 1 when zero is passed and allowZero is false (default)', () => {
    expect(qtyChecker('0')).toBe(1)
    expect(qtyChecker(0)).toBe(1)
  })

  it('returns 0 when zero is passed and allowZero is true', () => {
    expect(qtyChecker('0', true)).toBe(0)
    expect(qtyChecker(0, true)).toBe(0)
  })

  it('parses decimal to integer', () => {
    expect(qtyChecker('3.7')).toBe(3)
  })
})

describe('getVendorFromId', () => {
  const vendors = [
    { id: 1, name: 'Vendor A' },
    { id: 2, name: 'Vendor B' },
    { id: 3, name: 'Vendor C' },
  ]

  it('finds vendor by id', () => {
    expect(getVendorFromId(vendors, 1)).toEqual({ id: 1, name: 'Vendor A' })
    expect(getVendorFromId(vendors, 2)).toEqual({ id: 2, name: 'Vendor B' })
  })

  it('returns undefined when vendor not found', () => {
    expect(getVendorFromId(vendors, 99)).toBeUndefined()
  })

  it('returns undefined for empty vendors array', () => {
    expect(getVendorFromId([], 1)).toBeUndefined()
  })
})

describe('getTotalAmount', () => {
  it('calculates price * qty + tax', () => {
    // price=100, qty=2, taxRate=10 => total=200, tax=20, result=220
    expect(getTotalAmount(100, 2, 10)).toBe(220)
  })

  it('handles zero tax rate', () => {
    expect(getTotalAmount(50, 3, 0)).toBe(150)
  })

  it('handles single quantity', () => {
    expect(getTotalAmount(100, 1, 20)).toBe(120)
  })

  it('handles zero price', () => {
    expect(getTotalAmount(0, 5, 10)).toBe(0)
  })
})

describe('calculateTotal', () => {
  it('calculates subTotal, discountAmount, totalNet, totalCost correctly', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }, { totalAmount: 200 }],
      discount: '10',
      shippingCost: '25',
      fieldValueDetails: {},
    }
    const result = calculateTotal(purchaseOrder)
    expect(result.subTotal).toBe(300)
    expect(result.discountAmount).toBe(30)
    expect(result.totalNet).toBe(270)
    expect(result.totalCost).toBe(295)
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

  it('handles zero discount', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }],
      discount: '0',
      shippingCost: '0',
      fieldValueDetails: {},
    }
    const result = calculateTotal(purchaseOrder)
    expect(result.discountAmount).toBe(0)
    expect(result.totalNet).toBe(100)
  })

  it('handles custom fields with add operation', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }],
      discount: '0',
      shippingCost: '0',
      fieldValueDetails: { 999: 50 },
    }
    const customFields = [
      { id: 999, percentageField: false, attributes: { operation: 'add' } },
    ]
    const result = calculateTotal(purchaseOrder, customFields)
    expect(result.totalCost).toBe(150)
  })

  it('handles custom fields with subtract operation', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }],
      discount: '0',
      shippingCost: '0',
      fieldValueDetails: { 999: 20 },
    }
    const customFields = [
      { id: 999, percentageField: false, attributes: { operation: 'subtract' } },
    ]
    const result = calculateTotal(purchaseOrder, customFields)
    expect(result.totalCost).toBe(80)
  })

  it('handles percentage custom fields (add, not on shipping)', () => {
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
    // 10% of totalNet(200) = 20, totalCost = 200 + 20 = 220
    expect(result.totalCost).toBe(220)
  })

  it('handles percentage custom fields counting on net+shipping', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 200 }],
      discount: '0',
      shippingCost: '50',
      fieldValueDetails: { 999: 10 },
    }
    const customFields = [
      {
        id: 999,
        percentageField: true,
        attributes: { operation: 'add', countOnNetValueWithShipping: 'true' },
      },
    ]
    const result = calculateTotal(purchaseOrder, customFields)
    // totalNet=200, totalCost=200+50=250, 10% of 250 = 25, final=275
    expect(result.totalCost).toBe(275)
  })

  it('uses defaultValue when fieldValueDetails does not have the field', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }],
      discount: '0',
      shippingCost: '0',
      fieldValueDetails: {},
    }
    const customFields = [
      {
        id: 888,
        percentageField: false,
        defaultValue: 25,
        attributes: { operation: 'add' },
      },
    ]
    const result = calculateTotal(purchaseOrder, customFields)
    expect(result.totalCost).toBe(125)
  })

  it('stores custom field amount on result object', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }],
      discount: '0',
      shippingCost: '0',
      fieldValueDetails: { 777: 30 },
    }
    const customFields = [
      { id: 777, percentageField: false, attributes: { operation: 'add' } },
    ]
    const result = calculateTotal(purchaseOrder, customFields)
    expect(result['777Amount']).toBe(30)
  })

  it('preserves netPlusShippingAmount', () => {
    const purchaseOrder = {
      itemList: [{ totalAmount: 100 }],
      discount: '0',
      shippingCost: '20',
      fieldValueDetails: {},
    }
    const result = calculateTotal(purchaseOrder)
    expect(result.netPlusShippingAmount).toBe(120)
  })
})
