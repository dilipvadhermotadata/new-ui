<template>
  <div class="flex h-100" :style="showPreview ? { height: 'calc(100vh - 300px)' } : {}">
    <FlotoContentLoader v-if="!formBuilderLoaded" loading>
      <template #waiting>
        <FlotoDefaultSkeleton class="!p-0" />
      </template>
    </FlotoContentLoader>
    <template v-if="showPreview">
      <MCol :xxl="2" :xl="2" class="h-100">
        <FlotoScrollView class="h-100">
          <Controls :excluded="excludedControls" />
        </FlotoScrollView>
      </MCol>
      <MCol :xxl="10" :xl="10" class="flex flex-col border-left h-100" style="overflow-y: auto">
        <Preview
          :module-name="Constants.SERVICE_CATALOG"
          use-padding
          allow-request-field-mapping
          @field-preview-mounted="formBuilderLoaded = true"
        />
      </MCol>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import Constants from '@constants'
import Controls from '@modules/form/components/controls.vue'
import Preview from '@modules/form/components/preview.vue'
import { methods } from '@modules/form/state'
import { getFormApi } from '@modules/form/form-api'
import { getSystemFieldsApi } from '../service-catalog-api'

defineOptions({ name: 'ServiceCatalogUserForm' })

const props = defineProps({
  service: { type: Object, required: true },
})
const excludedControls = ['rating', 'slider', 'boolean']
const formBuilderLoaded = ref(false)
const showPreview = ref(false)

onMounted(() => {
  setTimeout(() => {
    showPreview.value = true
  }, 300)
})

// created() equivalent
methods.setCurrentModule('service_catalog')
methods
  .init(() => Promise.resolve([]))
  .then(() => getFormApi(Constants.SERVICE_CATALOG, props.service.id))
  .then((response) => {
    methods.setParentResourceId(response.id)
    methods.setFormElements(
      response.fields.map((f) => ({
        ...f,
        canDelete: f.inputType !== 'description',
      }))
    )
    methods.setLoading(false)
    methods.setInitialized(true)
    methods.setUsedSystemControls(response.systemFields)
    getSystemFieldsApi().then((controls) => {
      methods.setSystemControls(controls.map((c) => ({ ...c, icon: c.type })))
    })
  })
</script>
