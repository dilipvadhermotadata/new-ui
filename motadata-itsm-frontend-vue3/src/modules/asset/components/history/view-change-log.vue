<template>
  <div>
    <PropertyComponentItem
      v-if="details"
      :type="type"
      :field-details="fieldDetails"
      :item="details"
      :can-edit="false"
      :can-delete="false"
      :custom-fields="customFields"
      :col-size="6"
      :module-name="moduleName"
      disabled
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { transformAssetComponent } from '@/data/asset'
import {
  customFieldAttributesTypePrefix,
  customFieldAttributesModuleName,
} from '@/modules/asset/helpers/asset-custom-fields'
import { getAssetChangeLogComponentDataApi } from '../../asset-api'
import { useFormStore } from '@/state/form/formStore'
import PropertyComponentItem from '../propery-component-list/property-component-list-item.vue'
import { propertyComponentFieldMap } from '../../helpers/asset'

defineOptions({
  name: 'ViewChangeLog',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  type: { type: String, required: true },
  componentId: { type: Number, required: true },
  actionType: { type: String, default: undefined },
  componentDetailsId: { type: Number, required: true },
})

const formStore = useFormStore()

// Reactive data
const details = ref(null)
const propertyComponentFieldMapData = propertyComponentFieldMap()

// Computed
const fieldDetails = computed(() => {
  return propertyComponentFieldMapData[props.type]
})

const customFields = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(props.moduleName)
  return (
    ((formStore.assetForm || {}).fields || []).filter(
      (f) =>
        f.attributes.model === customFieldAttributesModuleName(props.moduleName) &&
        (f.attributes[`${typePrefix}PropertyType`] === props.type ||
          f.attributes[`${typePrefix}ComponentType`] === props.type)
    ) || []
  )
})

// Methods
const getComponentDetail = () => {
  getAssetChangeLogComponentDataApi(props.componentDetailsId).then((data) => {
    const detailsData = transformAssetComponent(JSON.parse(data.componentJson))
    details.value = detailsData
  })
}

// Lifecycle
onMounted(() => {
  getComponentDetail()
})
</script>
