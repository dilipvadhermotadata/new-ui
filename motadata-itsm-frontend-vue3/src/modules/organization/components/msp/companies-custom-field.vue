<template>
  <div class="flex flex-col h-100 mt-4">
    <MRow class="flex-1 min-h-0" :gutter="0">
      <MCol :size="4" class="h-full">
        <FlotoScrollView class="h-full">
          <Controls :excluded="excludedControls" />
        </FlotoScrollView>
      </MCol>
      <MCol :size="8" class="flex flex-col left-shadow-only h-full" style="overflow-y: auto">
        <Preview :allow-split-field="false" :module-name="moduleName" />
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { onBeforeUnmount } from 'vue'
import Constants from '@constants'
import { useFormMethods } from '@/state/form/helpers'
import Controls from '@modules/form/components/controls.vue'
import Preview from '@modules/form/components/preview.vue'
import { methods } from '@modules/form/state'
import { getFormApi } from '@modules/form/form-api'

defineOptions({ name: 'CompaniesCustomField' })
const { fetchCompanyForm } = useFormMethods()

const excludedControls = [
  'section',
  'label',
  'upload',
  'api',
  'dynamic',
  'rating',
  'slider',
  'boolean',
]
const moduleName = Constants.MSP_COMPANY

// equivalent of created()
methods.reset()
methods.setCurrentModule(moduleName)
methods
  .init(() => Promise.resolve([]))
  .then(() => getFormApi(moduleName))
  .then((response) => {
    methods.setParentResourceId(response.id)
    let fields = response.fields.filter((f) => f.inputType !== 'template')
    methods.setFormElements(fields)
    methods.setLoading(false)
    methods.setInitialized(true)
    methods.setUsedSystemControls(response.systemFields)
  })

// equivalent of onBeforeUnmount()
onBeforeUnmount(() => {
  fetchCompanyForm()
})
</script>

<style lang="less" scoped>
// left-shadow-only paints a 15px page-background strip at its bottom edge to mask
// the box-shadow's bleed. This column scrolls, so that strip rides with the content
// and paints over whichever field sits under it — Bug 43103. No bleed to mask here.
.left-shadow-only::after {
  content: none;
}
</style>
