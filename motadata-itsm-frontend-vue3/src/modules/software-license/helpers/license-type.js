import invert from 'lodash/invert'

export const licenseTypeSystemNameMap = {
  SINGLE_MACHINE: 'Single Machine',
  MULTIPLE_MACHINES: 'Multiple Machines',
  UNLIMITED_MACHINES: 'Unlimited Machines',
  NODE_LOCKED: 'Node Locked',
  SINGLE_USER: 'Single User',
  VOLUME_USERS: 'Volume Users',
  UNLIMITED_USERS: 'Unlimited Users',
  ENTERPRISE_SUBSCRIPTION: 'Enterprise Subscription',
  ENTERPRISE_PERPETUAL: 'Enterprise-Perpetual',
  OEM: 'OEM',
  FREE_LICENSE: 'Free License',
}

export const availableCountMap = {
  SINGLE_MACHINE: ['allocation', 'purchase', 'installation'],
  MULTIPLE_MACHINES: ['allocation', 'purchase', 'installation'],
  UNLIMITED_MACHINES: [],
  NODE_LOCKED: ['allocation', 'purchase', 'installation'],
  SINGLE_USER: ['allocation', 'purchase'],
  VOLUME_USERS: ['allocation', 'purchase'],
  UNLIMITED_USERS: [],
  ENTERPRISE_SUBSCRIPTION: [],
  ENTERPRISE_PERPETUAL: [],
  OEM: ['allocation', 'purchase', 'installation'],
  FREE_LICENSE: [],
}

export const getAvailableCountForLicenseType = (type) => {
  const inverted = invert(licenseTypeSystemNameMap)
  if (inverted[type]) {
    return availableCountMap[inverted[type]]
  }
  return []
}
