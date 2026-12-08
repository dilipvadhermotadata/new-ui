import { describe, it, expect } from 'vitest'
import { transformUsbConfiguration, transformUsbConfigurationForServer } from '@data/usb-configuration'

describe('usb-configuration.js', () => {
  const input = {
    id: 1,
    name: 'Block USB',
    description: 'Block all USB',
    usbConfigType: 'block',
    configApplicableOn: 'all',
    usbConfigAction: 'deny',
    platform: 'windows',
  }

  describe('transformUsbConfiguration', () => {
    it('maps all fields', () => {
      expect(transformUsbConfiguration(input)).toEqual(input)
    })
  })

  describe('transformUsbConfigurationForServer', () => {
    it('maps all fields including id', () => {
      expect(transformUsbConfigurationForServer(input)).toEqual(input)
    })
  })
})
