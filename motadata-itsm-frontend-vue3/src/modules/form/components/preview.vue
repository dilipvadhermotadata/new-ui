<template>
  <div class="!flex flex-col flex-grow !min-h-full h-full">
    <MRow :gutter="0">
      <MCol class="flex">
        <h5 class="text-primary inline-block mx-2 flex-1" :class="{ 'px-4': usePadding }">
          {{ previewTitle || t('module_form', { module: t(moduleName) }) }}
        </h5>
        <RequestFieldMappingDrawer v-if="allowRequestFieldMapping" :module-name="moduleName" />
      </MCol>
    </MRow>
    <MRow class="flex-grow min-h-0" :gutter="0">
      <MCol id="preview-holder" class="preview-holder !h-full">
        <FlotoContentLoader :loading="loading" skeleton="form" class="h-full">
          <div class="ant-form ant-form-vertical flex flex-1 h-full">
            <VueDraggable
              v-model="formElements"
              class="w-full flex flex-row flex-wrap h-full content-start"
              :class="{ 'px-4': usePadding }"
              :group="{
                name: 'control',
                pull: true,
                put: true,
              }"
              :fallback-on-body="true"
              :swap-threshold="0.65"
              :animation="150"
              :disabled="$attrs['disabled']"
              :clone="keepIdentity"
              @start="onDraggingStarted"
              @end="onDraggingEnded"
              @add="handleAdd"
              @update="handleMove"
            >
              <FieldPreview
                v-for="element in formElements"
                :key="element.guid"
                :field="element"
                :current-hover-active-item-id="currentHoverActiveItemId"
                :is-dragging="isDraggingField"
                :current-editing-item="currentActiveItem"
                :module-name="moduleName"
                :allow-split-field="allowSplitField"
                :hide-action="hideAction"
                @duplicate="(element) => duplicateField(element)"
                @field-change="(field) => updateSingleField(field, undefined, true)"
                @field-remove="(element) => removeFormElement(element, undefined, true)"
                @field-remove-trigger="(element) => setCurrentHoverActiveItemId(element.guid)"
                @field-edit="(element) => setCurrentActiveItem(element, undefined, undefined)"
                @field-hover-clear="() => clearCurrentHoverActiveItemId()"
                @field-preview-mounted="$emit('field-preview-mounted')"
              />
            </VueDraggable>
            <div
              v-if="formElements.length === 0"
              class="p-4 flex items-center justify-center absolute w-full italic"
              style="top: 48%"
            >
              {{ t('form_placeholder_text') }}
            </div>
          </div>
        </FlotoContentLoader>
      </MCol>
    </MRow>
    <EditField
      v-if="!$attrs['disabled']"
      :hide-supported-fields="hideSupportedFields"
      :module-name="moduleName"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useRoute } from 'vue-router'
import { methods, data } from '../state'
import EditField from './edit-field.vue'
import FieldPreview from './field-preview.vue'
import { VueDraggable } from 'vue-draggable-plus'
import RequestFieldMappingDrawer from './request-field-mapping/request-field-mapping-drawer.vue'
import { getSystemFieldSupportedDataApi } from '@modules/form/form-api'

defineOptions({
  name: 'FormControlPreview',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  usePadding: { type: Boolean, default: false },
  previewTitle: { type: String, default: undefined },
  allowSplitField: { type: Boolean, default: true },
  allowRequestFieldMapping: { type: Boolean, default: false },
  hideAction: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits([
  'field-preview-mounted',
  'field-change',
  'field-remove',
  'field-edit',
  'duplicate',
])

// Composables
const { t } = useI18n()
const route = useRoute()

// Reactive state
const loading = ref(false)
const hideSupportedFields = ref([])

// Bind directly to state via computed get/set so draggable mutations
// flow through state methods without watch feedback loops.
const formElements = computed({
  get() {
    return data.currentFormElements
  },
  set(val) {
    data.currentFormElements = val
  },
})

// Computed properties
const currentFormElements = computed(() => {
  return formElements.value
})

const currentHoverActiveItemId = computed(() => {
  return data.currentHoverActiveItemId
})

const isDraggingField = computed(() => {
  return data.isDraggingField
})

const currentActiveItem = computed(() => {
  return data.currentActiveItem
})

// Methods
const onDraggingStarted = () => {
  methods.onDraggingStarted()
}

const onDraggingEnded = () => {
  methods.onDraggingEnded()
}

// vue-draggable-plus deep-clones dragged items by default; the form state tracks
// fields by object identity, so hand over the original.
const keepIdentity = (element) => element

const handleAdd = ({ clonedData: element, newDraggableIndex: newIndex }) => {
  if (!element.id) {
    let addedElement = element
    // for cost field (price field) added costField attaributes true
    if (props.moduleName === Constants.PURCHASE && route.query.fieldType === 'price') {
      addedElement = {
        ...addedElement,
        percentageField: false,
        attributes: {
          ...addedElement.attributes,
          allowDecimal: true,
          costField: 'true',
          operation: 'add',
        },
      }
    }
    return methods.setCurrentActiveItem(addedElement, newIndex)
  }
  methods.addFormElement(element, newIndex, undefined, true)
}

const handleMove = ({ newDraggableIndex, oldDraggableIndex }) => {
  methods.moveElement(newDraggableIndex, oldDraggableIndex)
}

const duplicateField = (element) => {
  methods.duplicateField(element)
}

const updateSingleField = (field, sectionId, isPreview) => {
  methods.updateSingleField(field, sectionId, isPreview)
}

const removeFormElement = (element, sectionId, isPreview) => {
  methods.removeFormElement(element, sectionId, isPreview)
}

const setCurrentHoverActiveItemId = (id) => {
  methods.setCurrentHoverActiveItemId(id)
}

const setCurrentActiveItem = (element, index, sectionGuid) => {
  methods.setCurrentActiveItem(element, index, sectionGuid)
}

const clearCurrentHoverActiveItemId = () => {
  methods.clearCurrentHoverActiveItemId()
}

// Lifecycle
onMounted(async () => {
  loading.value = true
  try {
    const data = await getSystemFieldSupportedDataApi(props.moduleName)
    hideSupportedFields.value = (data || [])
      .filter((field) => field.hideSupported)
      .map((f) => f.paramName)
  } catch (error) {
    console.error('Failed to load system field data:', error)
  } finally {
    loading.value = false
  }
})
</script>

<style lang="less" scoped>
.preview-holder {
  display: flex;
  flex-direction: column;
  padding-bottom: 1.5rem;
  margin-top: 0.5rem;
  margin-bottom: 0.5rem;
}
</style>
