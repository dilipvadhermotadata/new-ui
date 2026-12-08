<template>
  <FlotoDrawer
    :open="!!currentActiveItem"
    ref="drawer"
    :keyboard="false"
    :mask-closable="false"
    :closable="false"
    :width="drawerWidth"
    @hide="handleHide"
  >
    <template v-slot:title>
      <h5 class="mb-0">
        {{
          currentActiveItem?.id
            ? t('edit')
            : currentActiveItem?.duplicate
              ? t('duplicate')
              : t('add')
        }}
        {{
          currentActiveItemControlName
            ? `${t('value_field', { value: t(currentActiveItemControlName) })}${
                currentActiveItem?.title ? ` : ${currentActiveItem.title}` : ''
              }`
            : currentActiveItem?.title
              ? `${t('field')} : ${currentActiveItem.title}`
              : t('field')
        }}
      </h5>
    </template>
    <FlotoForm ref="editForm" layout="vertical" @submit="handleFieldSave" @reset="handleCancel">
      <component
        :is="currentFieldPropertyComponent"
        :in-progress="inProgress"
        :model-value="currentActiveItem"
        :module-name="moduleName"
        v-bind="$attrs"
        @submit="submitForm"
        @cancel="handleCancel"
        @update:model-value="handleModelValueUpdate"
      ></component>
      <template v-slot:submit>
        <span />
      </template>
    </FlotoForm>
    <template v-slot:actions>
      <MRow>
        <MCol class="text-right">
          <MButton id="add-update-btn" :loading="inProgress" @click="submitForm">
            {{ currentActiveItem?.id ? t('update') : t('add') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="handleCancel">
            {{ t('cancel') }}
          </MButton>
        </MCol>
      </MRow>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { data, methods } from '../state'
import SystemFieldProperties from './field-properties/system/system-field-properties.vue'
import SectionFieldProperties from './field-properties/section.vue'
import TextFieldProperties from './field-properties/text.vue'
import DropdownFieldProperties from './field-properties/dropdown.vue'
import MultiSelectDropdownProperties from './field-properties/multi-select-dropdown.vue'
import AttachmentFieldProperties from './field-properties/attachment.vue'
import TextAreaFieldProperties from './field-properties/text-area.vue'
import RichTextAreaFieldProperties from './field-properties/rich-text-area.vue'
import LabelFieldProperties from './field-properties/label.vue'
import DatetimeFieldProperties from './field-properties/datetime.vue'
import NumberFieldProperties from './field-properties/number.vue'
import DependentFieldProperties from './field-properties/dependent.vue'
import ApiFieldProperties from './field-properties/api.vue'
import DynamicFieldProperties from './field-properties/dynamic.vue'
import RatingFieldProperties from './field-properties/rating.vue'
import SliderFieldProperties from './field-properties/slider.vue'
import BooleanFieldProperties from './field-properties/boolean.vue'
import UrlFieldProperties from './field-properties/url.vue'
import CurrencyFieldProperties from './field-properties/currency.vue'

defineOptions({
  name: 'EditField',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
})

// Template refs
const drawer = ref(null)
const editForm = ref(null)

// Reactive data
const inProgress = ref(false)
const isOpen = ref(true)

// Composables
const { t } = useI18n()

// Computed properties
const currentActiveItem = computed(() => {
  return data.currentActiveItem
})

const currentActiveItemControlName = computed(() => {
  if (!currentActiveItem.value || !currentActiveItem.value.type) return null

  const controlName =
    currentActiveItem.value.name ||
    (
      ((data.availableControls || {}).elements || []).find(
        (e) => e.type === currentActiveItem.value.type
      ) || {}
    ).name

  return controlName || null
})

const currentFieldPropertyComponent = computed(() => {
  if (!currentActiveItem.value || !currentActiveItem.value.type) return 'div'

  if (currentActiveItem.value.isSystemField) {
    return SystemFieldProperties
  }
  if (currentActiveItem.value.type === 'section') {
    return SectionFieldProperties
  }
  if (currentActiveItem.value.type === 'text') {
    return TextFieldProperties
  }
  if (currentActiveItem.value.type === 'number') {
    return NumberFieldProperties
  }
  if (currentActiveItem.value.type === 'datetime') {
    return DatetimeFieldProperties
  }
  if (['dropdown', 'radio', 'checkbox'].indexOf(currentActiveItem.value.type) >= 0) {
    return DropdownFieldProperties
  }
  if (currentActiveItem.value.type === 'multiSelectDropdown') {
    return MultiSelectDropdownProperties
  }
  if (currentActiveItem.value.type === 'textarea') {
    return TextAreaFieldProperties
  }
  if (currentActiveItem.value.type === 'richtextarea') {
    return RichTextAreaFieldProperties
  }
  if (currentActiveItem.value.type === 'upload') {
    return AttachmentFieldProperties
  }
  if (currentActiveItem.value.type === 'label') {
    return LabelFieldProperties
  }
  if (currentActiveItem.value.type === 'dependent') {
    return DependentFieldProperties
  }
  if (currentActiveItem.value.type === 'api') {
    return ApiFieldProperties
  }
  if (currentActiveItem.value.type === 'dynamic') {
    return DynamicFieldProperties
  }
  if (currentActiveItem.value.type === 'rating') {
    return RatingFieldProperties
  }
  if (currentActiveItem.value.type === 'slider') {
    return SliderFieldProperties
  }
  if (currentActiveItem.value.type === 'boolean') {
    return BooleanFieldProperties
  }
  if (currentActiveItem.value.type === 'url') {
    return UrlFieldProperties
  }
  if (currentActiveItem.value.type === 'currency') {
    return CurrencyFieldProperties
  }
  return 'div'
})

const drawerWidth = computed(() => {
  if (currentActiveItem.value && currentActiveItem.value.type === 'api') {
    return '50%'
  }
  return undefined
})

// Lifecycle
onMounted(() => {
  inProgress.value = false
})

// Methods
const submitForm = () => {
  editForm.value.submit()
}

const handleCancel = () => {
  drawer.value.hide()
  setTimeout(() => methods.cancelAddingItem(), 500)
}

const handleFieldSave = () => {
  inProgress.value = true
  methods
    .convertCurrentActiveItemToField()
    .then(() => {
      drawer.value.hide()
      // just allow drawer to finish its closing animation
      setTimeout(() => methods.clearCurrentActiveItem(), 500)
    })
    .catch(() => (inProgress.value = false))
}

const handleHide = () => {
  inProgress.value = false
}

const handleModelValueUpdate = (value) => {
  // Update the current active item when model value changes
  if (data.currentActiveItem) {
    Object.assign(data.currentActiveItem, value)
  }
}
</script>
