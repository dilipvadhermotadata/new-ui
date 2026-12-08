import { getRootPluaralTranslator } from '@utils/get-module-translator'
import { useLicenseStore } from '@/state/license/licenseStore'
import Constants from '@constants'
const __rootTc = getRootPluaralTranslator()

export const vulnViewTypeOptions = () => {
  // Bug 42811 — vuln_patch_cve_view surfaces patch-correlated data, so it must
  // only be offered when the Patch Management license is applied. Read the
  // store getter here (callers wrap this in a computed) so it stays reactive.
  const hasPatchLicense = (useLicenseStore().availableModules || []).includes(Constants.PATCH)
  return [
    ...(hasPatchLicense
      ? [{ text: __rootTc('vulnerability', 2), key: 'vuln_patch_cve_view' }]
      : []),
    { text: __rootTc('detected_cves'), key: 'cve_view' },
    { text: __rootTc('endpoint', 2), key: 'endpoint_view' },
  ]
}
