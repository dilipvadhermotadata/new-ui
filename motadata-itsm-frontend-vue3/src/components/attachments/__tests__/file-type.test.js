import { describe, it, expect } from 'vitest'
import { fileExtension, fileTypeLabel, fileTypePalette } from '../file-type'

describe('file-type', () => {
  it('reads the extension off the last dot', () => {
    expect(fileExtension('vpn-config.backup.ZIP')).toBe('zip')
  })

  it('treats a dotless name as having no extension', () => {
    expect(fileExtension('README')).toBe('')
    expect(fileTypeLabel('README')).toBe('FILE')
  })

  it('caps the badge at four characters', () => {
    expect(fileTypeLabel('sheet.numbers')).toBe('NUMB')
  })

  it('colours known groups and falls back for the rest', () => {
    expect(fileTypePalette('a.pdf').text).toBe('#B42318')
    expect(fileTypePalette('a.csv')).toEqual(fileTypePalette('a.xlsx'))
    expect(fileTypePalette('a.unknown')).toEqual(fileTypePalette('README'))
  })
})
