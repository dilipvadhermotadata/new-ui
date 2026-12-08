import api from '@api'
import { getRootTranslator, getRootPluaralTranslator } from '@utils/get-module-translator'
import {
  transformUsbConfiguration,
  transformUsbConfigurationForServer,
} from '@data/usb-configuration'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const buildQualifications = (qualificationFactors) => {
  const quals = []
  if (qualificationFactors.name) {
    quals.push(
      buildRelationalQualificationStructure(
        'name',
        'contains',
        qualificationFactors.name,
        'string',
        'db'
      )
    )
  }
  if (qualificationFactors.excludedIds) {
    quals.push(
      buildRelationalQualificationStructure(
        'id',
        'not_in',
        qualificationFactors.excludedIds,
        'long',
        'db'
      )
    )
  }
  if (qualificationFactors.ids) {
    quals.push(
      buildRelationalQualificationStructure('id', 'in', qualificationFactors.ids, 'long', 'db')
    )
  }
  return quals
}

export function getUsbConfigurationSupportedDataApi() {
  return api.get(`/asset/configuration/usbconfiguration/supporteddata`)
}

export function getUsbConfigurationApi(filters, searchCriterias, limit, offset) {
  const qualDetails = [
    ...((searchCriterias || {}).quals || []),
    ...(filters.name || filters.excludedIds || filters.ids ? buildQualifications(filters) : []),
  ]
  return api
    .post(
      `/asset/configuration/usbconfiguration/search/byqual`,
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
        items: (data.objectList || []).map(transformUsbConfiguration) || [],
        total: data.totalCount,
      }
    })
}

export function deleteUsbConfigurationApi(id) {
  return api.delete(`/asset/configuration/usbconfiguration/${id}`, {
    message: __rootT('deleted_successfully', {
      resource: __rootTc('usb_configuration'),
    }),
  })
}

export function createUsbConfigurationApi(data) {
  return api
    .post(`/asset/configuration/usbconfiguration`, transformUsbConfigurationForServer(data), {
      message: __rootT('created_successfully', {
        resource: __rootTc('usb_configuration'),
      }),
    })
    .then(transformUsbConfiguration)
}

export function updateUsbConfigurationApi(data) {
  return api
    .patch(
      `/asset/configuration/usbconfiguration/${data.id}`,
      transformUsbConfigurationForServer(data),
      {
        message: __rootT('updated_successfully', {
          resource: __rootTc('usb_configuration'),
        }),
      }
    )
    .then(transformUsbConfiguration)
}
