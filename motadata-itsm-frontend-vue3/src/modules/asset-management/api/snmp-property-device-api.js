import api from '@/api'
import { buildFlatQualificationStructure } from '@/data/qualification'
import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'
import {
  transformSnmpPropertyDevice,
  transformSnmpPropertyDeviceForServer,
} from '@/data/snmp-property-device'
const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

export function getSnmpPropertyDeviceApi(searchCriteria, limit, offset) {
  const qualDetails = [...((searchCriteria || {}).quals || [])]
  return api
    .post(
      `/snmppropertydevice/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 1000 : limit,
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: (data.objectList || []).map(transformSnmpPropertyDevice),
        total: data.totalCount,
      }
    })
}
export function createSnmpPropertyDeviceApi(data) {
  return api
    .post(`/snmppropertydevice`, transformSnmpPropertyDeviceForServer(data), {
      message: __rootT('added_successfully', {
        resource: __rootTc('snmp_device'),
      }),
    })
    .then(transformSnmpPropertyDevice)
}

export function updateSnmpPropertyDeviceApi(data) {
  return api
    .patch(`/snmppropertydevice/${data.id}`, transformSnmpPropertyDeviceForServer(data), {
      message: __rootT('updated_successfully', {
        resource: __rootTc('snmp_device'),
      }),
    })
    .then(transformSnmpPropertyDevice)
}
export function deleteSnmpPropertyDeviceApi(id) {
  return api.delete(`/snmppropertydevice/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('snmp_device'),
    }),
  })
}
