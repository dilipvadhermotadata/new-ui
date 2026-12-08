/**
 * Test type: Unit
 * Covers: modules/asset/components/propery-component-list/component-icons.js
 * — every component type maps to its icon string, with a fallback.
 */
import { describe, it, expect } from 'vitest'

import { componentIcon } from '../component-icons.js'

describe('componentIcon', () => {
  const expected = {
    computer_system_component: 'monitor',
    os_component: 'disc',
    bios_component: 'circuit-board',
    ram_component: 'memory-stick',
    processor_component: 'cpu',
    network_adapter_component: 'ethernet-port',
    snmp_interface_component: 'ethernet-port',
    motherboard_component: 'circuit-board',
    physical_disk_component: 'hard-drive',
    logical_disk_component: 'hard-drive',
    monitor_component: 'monitor',
    keyboard_component: 'keyboard',
    pointing_device_component: 'mouse',
    shared_folder_component: 'folder',
    usb_hub_component: 'plug',
    usb_controller_component: 'plug',
  }

  it.each(Object.entries(expected))('maps %s to %s', (type, icon) => {
    expect(componentIcon(type)).toBe(icon)
  })

  it('falls back to app-window for an unknown component type', () => {
    expect(componentIcon('some_unknown_component')).toBe('app-window')
  })

  it('falls back to app-window for undefined or null input', () => {
    expect(componentIcon(undefined)).toBe('app-window')
    expect(componentIcon(null)).toBe('app-window')
  })

  it('falls back to app-window for an empty string', () => {
    expect(componentIcon('')).toBe('app-window')
  })
})
