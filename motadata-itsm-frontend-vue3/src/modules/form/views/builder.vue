<template>
  <AdminPage :remove-scroll="true">
    <FlotoFixedView :gutter="0">
      <MRow class="flex-grow h-full" :gutter="0">
        <MCol :size="2" class="h-full">
          <FlotoScrollView class="h-full">
            <Controls :excluded="excludedControls" />
          </FlotoScrollView>
        </MCol>
        <!-- pl-2/pr-2 not px-2: this padding spaces content off the border-left divider,
             and the admin shell's gutter rule flattens `px-*` (admin-ui.less). -->
        <MCol :size="10" class="flex flex-col border-left h-full overflow-x-hidden pl-2 pr-2">
          <Preview
            :module-name="$route.params.moduleName"
            :allow-split-field="allowSplitField"
            :allow-request-field-mapping="allowRequestFieldMapping"
          />
        </MCol>
      </MRow>
    </FlotoFixedView>
  </AdminPage>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import Constants from '@constants'
import { data, methods } from '../state'
import { getFormApi } from '../form-api'
import { useFormMethods } from '@state/form/helpers'
import Controls from '../components/controls.vue'
import Preview from '../components/preview.vue'

defineOptions({
  name: 'FormBuilder',
})

const route = useRoute()
const formMethods = useFormMethods()

const excludedControls = ref([])

// Initialize excluded controls based on module
const initializeExcludedControls = () => {
  excludedControls.value = []

  if ([Constants.USER, Constants.FEEDBACK].indexOf(route.params.moduleName) >= 0) {
    excludedControls.value = ['section', 'upload']
  }
  if ([Constants.CONTRACT].indexOf(route.params.moduleName) >= 0) {
    excludedControls.value = ['label']
  }
  if ([Constants.PRODUCT, Constants.VENDOR].indexOf(route.params.moduleName) >= 0) {
    excludedControls.value = ['section', 'label']
  }
  if ([Constants.SOFTWARE_LICENSE].indexOf(route.params.moduleName) >= 0) {
    excludedControls.value = ['section']
  }
  if (route.params.moduleName === Constants.PURCHASE && route.query.fieldType === 'price') {
    excludedControls.value = [
      'text',
      'textarea',
      'dropdown',
      'datetime',
      'checkbox',
      'radio',
      'upload',
      'section',
      'label',
      'dependent',
      'multiSelectDropdown',
      'richtextarea',
      'url',
    ]
  }
  // api field allowd in only request
  if (route.params.moduleName !== Constants.REQUEST) {
    excludedControls.value = [...excludedControls.value, 'api', 'dynamic']
  }
  if ([Constants.USER_SURVEY].indexOf(route.params.moduleName) >= 0) {
    excludedControls.value = [...excludedControls.value, 'richtextarea']
  }
  if (
    [Constants.FEEDBACK, Constants.VENDOR, Constants.PRODUCT].indexOf(route.params.moduleName) >= 0
  ) {
    excludedControls.value = [...excludedControls.value, 'dependent']
  }
  // A feedback response takes a URL but never an amount, so Currency is dropped while URL stays.
  if (route.params.moduleName === Constants.FEEDBACK) {
    excludedControls.value = [...excludedControls.value, 'currency']
  }
  // rating, boolean, slider field allow in only user survey
  if (
    route.params.moduleName !== Constants.USER_SURVEY &&
    route.params.moduleName !== Constants.FEEDBACK
  ) {
    excludedControls.value = [...excludedControls.value, 'rating', 'boolean', 'slider']
  }
}

// Computed properties
const allowSplitField = computed(() => {
  // All fields will be in full width only
  if (route.params.moduleName === Constants.PURCHASE && route.query.fieldType === 'price') {
    return false
  }
  if ([Constants.FEEDBACK].indexOf(route.params.moduleName) === -1) {
    return true
  }
  return false
})

const allowRequestFieldMapping = computed(() => {
  return [Constants.REQUEST].indexOf(route.params.moduleName) >= 0
})

// Initialize form
const initializeForm = async () => {
  methods.setCurrentModule(route.params.moduleName)
  // Also populate Pinia form store so drawer components (e.g. field mapping) can access fields
  formMethods.fetchForm(route.params.moduleName)
  formMethods.fetchForm(Constants.USER)
  await methods
    .init(() => Promise.resolve([]))
    .then(() => getFormApi(route.params.moduleName))
    .then((response) => {
      methods.setParentResourceId(response.id)
      let fields = response.fields // .filter((f) => f.inputType !== 'template')
      // only cost field of purchase module
      if (route.params.moduleName === Constants.PURCHASE) {
        if (route.query.fieldType === 'price') {
          fields = fields.filter((f) => f.attributes.costField === 'true')
        } else {
          fields = fields.filter(
            (f) => !f.attributes.costField || f.attributes.costField === 'false'
          )
        }
      }
      methods.setFormElements(fields)
      methods.setLoading(false)
      methods.setInitialized(true)
      methods.setUsedSystemControls(response.systemFields)
    })
}

onMounted(() => {
  initializeExcludedControls()
  initializeForm()
})
</script>
