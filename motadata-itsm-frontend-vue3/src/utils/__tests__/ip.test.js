import { describe, it, expect } from 'vitest'
import { MAX_IPS_IN_RANGE, isIpV4, ipToLong, isIpInRange } from '../ip'

describe('isIpV4', () => {
  it.each(['0.0.0.0', '255.255.255.255', '192.168.1.1', '10.0.0.1'])('accepts %s', (ip) => {
    expect(isIpV4(ip)).toBe(true)
  })

  it.each([
    ['256.0.0.1', 'octet above 255'],
    ['192.168.1', 'only three octets'],
    ['192.168.1.1.1', 'five octets'],
    ['192.168.1.', 'trailing dot'],
    ['192.168.1.a', 'non-numeric octet'],
    ['192.168.1.-1', 'negative octet'],
    ['', 'empty string'],
    ['1.1.1.1 ', 'trailing space'],
  ])('rejects %s (%s)', (ip) => {
    expect(isIpV4(ip)).toBe(false)
  })

  it.each([
    [null, 'null'],
    [undefined, 'undefined'],
    [3232235777, 'a number'],
    [{}, 'an object'],
  ])('rejects %s (%s) rather than throwing', (value) => {
    expect(isIpV4(value)).toBe(false)
  })

  it('accepts zero-padded octets, which the input mask allows', () => {
    expect(isIpV4('010.001.001.001')).toBe(true)
  })
})

describe('ipToLong', () => {
  it('maps the bounds of the address space', () => {
    expect(ipToLong('0.0.0.0')).toBe(0)
    expect(ipToLong('255.255.255.255')).toBe(4294967295)
  })

  it('weights each octet by its position', () => {
    expect(ipToLong('0.0.0.1')).toBe(1)
    expect(ipToLong('0.0.1.0')).toBe(256)
    expect(ipToLong('0.1.0.0')).toBe(65536)
    expect(ipToLong('1.0.0.0')).toBe(16777216)
  })

  it('orders numerically where a string compare would not', () => {
    // '192.168.9.1' > '192.168.10.1' as strings, but 9 < 10 as octets
    expect(ipToLong('192.168.9.1')).toBeLessThan(ipToLong('192.168.10.1'))
  })

  it('is monotonic across an octet rollover', () => {
    expect(ipToLong('192.168.1.255')).toBeLessThan(ipToLong('192.168.2.0'))
  })
})

describe('isIpInRange', () => {
  it('includes both edges of the range', () => {
    expect(isIpInRange('192.168.1.1', '192.168.1.1', '192.168.1.100')).toBe(true)
    expect(isIpInRange('192.168.1.100', '192.168.1.1', '192.168.1.100')).toBe(true)
  })

  it('includes an address inside the range', () => {
    expect(isIpInRange('192.168.1.50', '192.168.1.1', '192.168.1.100')).toBe(true)
  })

  it('excludes addresses just outside either edge', () => {
    expect(isIpInRange('192.168.1.0', '192.168.1.1', '192.168.1.100')).toBe(false)
    expect(isIpInRange('192.168.1.101', '192.168.1.1', '192.168.1.100')).toBe(false)
  })

  it('compares numerically across octets, not lexically', () => {
    expect(isIpInRange('192.168.9.1', '192.168.1.1', '192.168.10.1')).toBe(true)
  })

  it('spans octet boundaries', () => {
    expect(isIpInRange('192.168.2.5', '192.168.1.250', '192.168.3.10')).toBe(true)
  })

  it('matches a single-address range', () => {
    expect(isIpInRange('10.0.0.5', '10.0.0.5', '10.0.0.5')).toBe(true)
    expect(isIpInRange('10.0.0.6', '10.0.0.5', '10.0.0.5')).toBe(false)
  })

  it('matches nothing when the range is inverted', () => {
    expect(isIpInRange('192.168.1.50', '192.168.1.100', '192.168.1.1')).toBe(false)
  })

  it.each([
    ['not-an-ip', '192.168.1.1', '192.168.1.100', 'target'],
    ['192.168.1.50', 'not-an-ip', '192.168.1.100', 'start'],
    ['192.168.1.50', '192.168.1.1', 'not-an-ip', 'end'],
  ])('returns false when the %s is invalid, so callers need not pre-validate', (ip, start, end) => {
    expect(isIpInRange(ip, start, end)).toBe(false)
  })

  it.each([null, undefined, 12345])('returns false for %s rather than throwing', (value) => {
    expect(isIpInRange(value, '192.168.1.1', '192.168.1.100')).toBe(false)
  })
})

describe('MAX_IPS_IN_RANGE', () => {
  it('caps a range at one octet so this stays a filter, not a subnet scan', () => {
    expect(MAX_IPS_IN_RANGE).toBe(255)
  })

  it('is the span of the widest range the validator should accept', () => {
    const span = ipToLong('192.168.1.255') - ipToLong('192.168.1.0')
    expect(span).toBe(MAX_IPS_IN_RANGE)
  })
})
