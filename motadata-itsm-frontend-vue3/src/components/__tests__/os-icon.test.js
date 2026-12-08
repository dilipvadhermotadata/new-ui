import { describe, it, expect } from 'vitest'
import { osIconName } from '@components/os-icon.js'

describe('osIconName', () => {
  it('matches Windows variants', () => {
    expect(osIconName('Microsoft Windows 11 Pro')).toBe('windowsIcon')
    expect(osIconName('Windows Server 2022')).toBe('windowsIcon')
  })

  it('matches Linux variants including named distros', () => {
    expect(osIconName('Ubuntu Linux 22.04 LTS')).toBe('linuxIcon')
    expect(osIconName('CentOS 8')).toBe('linuxIcon')
    expect(osIconName('Red Hat Enterprise Linux 9')).toBe('linuxIcon')
  })

  it('matches macOS/Darwin variants', () => {
    expect(osIconName('macOS 14 Sonoma')).toBe('macosIcon')
    expect(osIconName('Darwin Kernel')).toBe('macosIcon')
  })

  it('is case-insensitive', () => {
    expect(osIconName('WINDOWS 10')).toBe('windowsIcon')
    expect(osIconName('linux mint')).toBe('linuxIcon')
  })

  it('falls back to otherIcon for unrecognized or missing osName', () => {
    expect(osIconName('FreeBSD')).toBe('otherIcon')
    expect(osIconName('')).toBe('otherIcon')
    expect(osIconName(undefined)).toBe('otherIcon')
    expect(osIconName(null)).toBe('otherIcon')
  })
})
