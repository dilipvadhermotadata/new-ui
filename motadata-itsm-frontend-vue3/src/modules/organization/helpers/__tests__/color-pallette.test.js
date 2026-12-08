import { describe, it, expect } from 'vitest'
import {
  blueMagentaColorPallette,
  greenColorPallette,
  redColorPallette,
  orangeColorPallette,
} from '../color-pallette'

describe('color-pallette', () => {
  it('blueMagentaColorPallette has primary color for light theme', () => {
    expect(blueMagentaColorPallette['general@@light_theme@@--primary']).toBe('#69568C')
  })

  it('blueMagentaColorPallette has primary color for dark theme', () => {
    expect(blueMagentaColorPallette['general@@dark_theme@@--primary']).toBe('#69568C')
  })

  it('greenColorPallette has green primary', () => {
    expect(greenColorPallette['general@@light_theme@@--primary']).toBe('#609E55')
  })

  it('redColorPallette has red primary', () => {
    expect(redColorPallette['general@@light_theme@@--primary']).toBe('#D20C40')
  })

  it('orangeColorPallette has orange primary', () => {
    expect(orangeColorPallette['general@@light_theme@@--primary']).toBe('#F37123')
  })

  it('all palettes use same secondary-red value', () => {
    const red = '#ec5b5b'
    expect(blueMagentaColorPallette['general@@light_theme@@--secondary-red']).toBe(red)
    expect(greenColorPallette['general@@light_theme@@--secondary-red']).toBe(red)
    expect(redColorPallette['general@@light_theme@@--secondary-red']).toBe(red)
    expect(orangeColorPallette['general@@light_theme@@--secondary-red']).toBe(red)
  })
})
