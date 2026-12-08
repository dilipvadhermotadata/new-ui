// Lucide names mirroring the reference's Hardware tab (monitor/disc/circuit-board/cpu…).
const COMPONENT_ICONS = {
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
  user_component: 'users',
}

export const componentIcon = (type) => COMPONENT_ICONS[type] || 'app-window'
