import api from '@/api'

import { getRootTranslator, getRootPluaralTranslator } from '@/utils/get-module-translator'

const __rootT = getRootTranslator()
const __rootTc = getRootPluaralTranslator()

const transformDnsConfiguration = (dns) => {
  return {
    id: dns.id,
    primaryDns: dns.primaryDns,
    secondaryDns: dns.secondaryDns,
    baseUrl: dns.baseUrl,
  }
}

const transformDnsConfigurationForServer = (dns) => {
  return {
    id: dns.id,
    primaryDns: dns.primaryDns,
    secondaryDns: dns.secondaryDns,
    baseUrl: dns.baseUrl,
  }
}

export function updateDnsConfigurationApi(data) {
  return api.patch(`/dnsconfig`, transformDnsConfigurationForServer(data), {
    message: __rootT('updated_successfully', {
      resource: __rootTc('dns_configuration'),
    }),
  })
}

export function getDnsConfigurationApi() {
  return api.get(`/dnsconfig`).then((data) => transformDnsConfiguration(data))
}
