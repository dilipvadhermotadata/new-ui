import { computed, unref } from 'vue'
import { useFormComputed } from '@/state/form/helpers'
import { useFormStore } from '@/state/form/formStore'
import { useAssetTypeComputed } from '@/state/asset-type/helpers'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import { findValuePathWithItems } from '@data/recursive'
import {
  customFieldsForAllAssetType,
  customFieldAttributesTypePrefix,
  customFieldAttributesModuleName,
} from '@modules/asset/helpers/asset-custom-fields'
import constants from '@/constants'

/**
 * Asset custom-field selection, extracted from property-container.vue when the
 * custom fields moved into the detail sidebar. Two consumers now need the same
 * derivation and neither owns the other: the sidebar section renders the
 * fields, and the Properties tab still needs `totalCustomFields` to decide
 * whether a CMDB record has any property content at all.
 *
 * @param {import('vue').Ref<object>|object} resource - the asset/CI
 * @param {import('vue').Ref<string>|string} moduleName
 */
export function useAssetCustomFields(resource, moduleName) {
  const { assetForm } = useFormComputed()
  const formStore = useFormStore()
  const { assetTypes } = useAssetTypeComputed()
  const { ciTypes } = useCiTypeComputed()

  const module = computed(() => unref(moduleName))
  const asset = computed(() => unref(resource) || {})
  const typePrefix = computed(() => customFieldAttributesTypePrefix(module.value))

  const isFormLoading = computed(() => formStore.isLoading(constants.ASSET))

  const assetTypeId = computed(() => asset.value[`${typePrefix.value}TypeId`])

  const customFields = computed(() => {
    if (isFormLoading.value) return []
    return (
      ((assetForm.value || {}).fields || []).filter(
        (f) =>
          f.attributes.model === customFieldAttributesModuleName(module.value) &&
          !f.attributes[`${typePrefix.value}PropertyType`] &&
          !f.attributes[`${typePrefix.value}ComponentType`]
      ) || []
    )
  })

  const selectedAssetTypes = computed(() => {
    if (!assetTypeId.value) return {}
    const collection = (typePrefix.value === 'asset' ? assetTypes.value : ciTypes.value) || []
    const path = findValuePathWithItems(collection, assetTypeId.value) || []
    return { list: path, ...path[0] }
  })

  const customFieldsForAll = computed(() =>
    customFieldsForAllAssetType(customFields.value, module.value)
  )

  const availableCustomFieldForAssetType = computed(() => {
    if (!assetTypeId.value) return {}
    const assetTypeFields = {}
    ;(selectedAssetTypes.value.list || []).forEach((p) => {
      assetTypeFields[p.id] = customFields.value.filter(
        (f) => f.attributes[`${typePrefix.value}TypeId`] === String(p.id)
      )
    })
    return assetTypeFields
  })

  const totalCustomFields = computed(() => {
    const byType = availableCustomFieldForAssetType.value
    return Object.keys(byType).reduce((acc, k) => acc.concat(byType[k]), [
      ...customFieldsForAll.value,
    ])
  })

  return {
    assetTypeId,
    customFields,
    selectedAssetTypes,
    customFieldsForAll,
    availableCustomFieldForAssetType,
    totalCustomFields,
  }
}
