/**
 * Test type: Unit (pure helper)
 * Covers: options-map.js pure mapping/transform functions
 */
import { describe, it, expect } from 'vitest'
import { osPlatformOptions, architectureOptions, systemHealthSettingOptions } from '../options-map'

describe('osPlatformOptions', () => {
  it('returns an array of OS platform options', () => {
    const options = osPlatformOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBeGreaterThan(0)
  })

  it('each option has text and key properties', () => {
    const options = osPlatformOptions()
    options.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('key')
      expect(typeof opt.text).toBe('string')
      expect(typeof opt.key).toBe('string')
    })
  })

  it('includes Windows option', () => {
    const options = osPlatformOptions()
    expect(options.find((o) => o.key === 'windows')).toEqual({
      text: 'Windows',
      key: 'windows',
    })
  })

  it('includes MAC option', () => {
    const options = osPlatformOptions()
    expect(options.find((o) => o.key === 'mac')).toEqual({
      text: 'MAC',
      key: 'mac',
    })
  })

  it('includes all Linux variants', () => {
    const options = osPlatformOptions()
    const linuxKeys = options.filter((o) => o.key.startsWith('unix_')).map((o) => o.key)
    expect(linuxKeys).toEqual(
      expect.arrayContaining([
        'unix_ubuntu',
        'unix_mint',
        'unix_centos',
        'unix_red_hat',
        'unix_open_suse',
        'unix_suse',
        'unix_debian',
        'unix_pardus',
        'unix_oracle_linux',
        'unix_rocky_linux',
        'unix_alma_linux',
      ])
    )
  })

  it('returns a new array each call', () => {
    const a = osPlatformOptions()
    const b = osPlatformOptions()
    expect(a).not.toBe(b)
    expect(a).toEqual(b)
  })
})

describe('architectureOptions', () => {
  it('returns an array of architecture options', () => {
    const options = architectureOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBe(5)
  })

  it('each option has text and key', () => {
    const options = architectureOptions()
    options.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('key')
    })
  })

  it('includes All, 64 BIT, 32 BIT, ARM64, None', () => {
    const options = architectureOptions()
    const keys = options.map((o) => o.key)
    expect(keys).toEqual(['all', 'bit_64', 'bit_32', 'arm64', 'none'])
  })

  it('returns correct text values', () => {
    const options = architectureOptions()
    const texts = options.map((o) => o.text)
    expect(texts).toEqual(['All', '64 BIT', '32 BIT', 'ARM64', 'None'])
  })
})

describe('systemHealthSettingOptions', () => {
  it('returns an array of health options', () => {
    const options = systemHealthSettingOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBe(3)
  })

  it('each option has text, key, and color', () => {
    const options = systemHealthSettingOptions()
    options.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('key')
      expect(opt).toHaveProperty('color')
    })
  })

  it('has correct health levels', () => {
    const options = systemHealthSettingOptions()
    expect(options).toEqual([
      { text: 'Healthy', key: 'healthy', color: '#3CB371' },
      { text: 'Vulnerable', key: 'vulnerable', color: '#f58518' },
      {
        text: 'Highly Vulnerable',
        key: 'highly_vulnerable',
        color: '#ff3636',
      },
    ])
  })
})
