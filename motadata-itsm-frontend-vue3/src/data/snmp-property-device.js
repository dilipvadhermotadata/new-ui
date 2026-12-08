export function transformSnmpPropertyDevice(snmppropertydevice) {
  return {
    id: snmppropertydevice.id,
    name: snmppropertydevice.name,
    systemOid: snmppropertydevice.systemOid,
    assetTypeId: snmppropertydevice.assetTypeId,
    ciTypeId: snmppropertydevice.ciTypeId,
    manufacturerId: snmppropertydevice.manufacturerId,
    description: snmppropertydevice.description,
    canDelete: snmppropertydevice.deleteableOob,
    canEdit: snmppropertydevice.updatebleOob,
  }
}

export function transformSnmpPropertyDeviceForServer(snmppropertydevice) {
  return {
    id: snmppropertydevice.id,
    name: snmppropertydevice.name,
    systemOid: snmppropertydevice.systemOid,
    assetTypeId: snmppropertydevice.assetTypeId,
    ciTypeId: snmppropertydevice.ciTypeId,
    manufacturerId: snmppropertydevice.manufacturerId,
    description: snmppropertydevice.description,
  }
}
