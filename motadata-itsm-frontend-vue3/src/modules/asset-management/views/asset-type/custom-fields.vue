<template>
  <FlotoFixedView :gutter="0">
    <FlotoPageHeader
      use-divider
      class="px-4"
      :use-padding="false"
      :back-link="
        modules.getModuleRoute('asset-management', route.query.type, {
          query: {
            moduleName: route.query.moduleName,
            type: route.query.type,
          },
        })
      "
      :title="`${tc('module_custom_fields', { module: route.query.moduleName })}`"
    >
    </FlotoPageHeader>
    <div class="flex flex-col flex-1 min-h-0 overflow-hidden">
      <AssetCustomForm :filed-attributes="fieldAttributes" :module-name="moduleName" />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { customFieldAttributesTypePrefix } from '@/modules/asset/helpers/asset-custom-fields'
import AssetCustomForm from '../../components/asset-type/asset-custom-form.vue'

defineOptions({ name: 'AssetCustomFields' })

const route = useRoute()
const { tc } = useI18n()
const modules = useModules()

const moduleName = route.query.moduleName

const fieldAttributes = computed(() => {
  const typePrefix = customFieldAttributesTypePrefix(moduleName)
  return {
    model: moduleName,
    [`${typePrefix}TypeId`]: 'all',
    [`${typePrefix}PropertyType`]: '',
    [`${typePrefix}ComponentType`]: '',
  }
})
</script>
