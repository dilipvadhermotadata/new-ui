import { ref, computed, watch } from 'vue'
import { getServiceCatalogApi } from '@/modules/service-catalog/service-catalog-api'
import { useLicenseComputed } from '@/state/license'
import constants from '@/constants'

/**
 * Drives Link Asset / Link CI button visibility for the ticket conversion forms
 * (SR→SR change-service split view and Incident→SR overwrite form).
 *
 * Visibility mirrors the direct create form (request-service.vue): the target
 * Service Request's `allowRequesterToLinkMyAsset` / `allowRequesterToLinkMyCi`
 * toggles gate the buttons, additionally requiring the Asset / CMDB module to be
 * licensed. Conversion is a technician-side flow, so the portal-login branches
 * from request-service.vue do not apply here.
 *
 * @param {() => (number|undefined)} getServiceCatalogId reactive getter for the
 *   target Service Request's catalog id.
 */
export function useLinkAssetCi(getServiceCatalogId) {
  const { availableModules } = useLicenseComputed()

  const serviceConfig = ref({})
  const selectedAssets = ref([])
  const selectedCi = ref([])

  const loadConfig = async (id) => {
    if (!id) {
      serviceConfig.value = {}
      return
    }
    try {
      serviceConfig.value = await getServiceCatalogApi(id)
    } catch (error) {
      serviceConfig.value = {}
    }
  }

  watch(
    getServiceCatalogId,
    (id) => {
      // Reset selection whenever the target service changes so stale links from
      // a previously chosen service never leak into the new conversion payload.
      selectedAssets.value = []
      selectedCi.value = []
      loadConfig(id)
    },
    { immediate: true }
  )

  const showAssetLinkButton = computed(
    () =>
      (availableModules.value || []).indexOf(constants.ASSET) !== -1 &&
      !!serviceConfig.value.allowRequesterToLinkMyAsset
  )

  const showCiLinkButton = computed(
    () =>
      (availableModules.value || []).indexOf(constants.CMDB) !== -1 &&
      !!serviceConfig.value.allowRequesterToLinkMyCi
  )

  // Server payload shape ("assetId:assetModel"), identical to request-service.vue.
  const assetLinkIds = computed(() => selectedAssets.value.map((a) => `${a.id}:${a.model}`))
  const ciLinkIds = computed(() => selectedCi.value.map((a) => `${a.id}:${a.model}`))

  return {
    serviceConfig,
    selectedAssets,
    selectedCi,
    showAssetLinkButton,
    showCiLinkButton,
    assetLinkIds,
    ciLinkIds,
  }
}
