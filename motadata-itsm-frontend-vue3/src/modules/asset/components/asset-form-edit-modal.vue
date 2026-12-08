<template>
  <FormHelperProvider>
    <AssetFormEdit v-bind="attrs" :asset-model="assetModel" />
  </FormHelperProvider>
</template>

<script setup>
import { useAttrs } from 'vue'
import AssetFormEdit from './asset-form-edit.vue'
import FormHelperProvider from '@components/form-helper/form-helper-provider.vue'

defineOptions({
  name: 'AssetFormEditModal',
})

const attrs = useAttrs()
const props = defineProps({
  assetModel: {
    type: String,
    required: true,
  },
})
</script>
