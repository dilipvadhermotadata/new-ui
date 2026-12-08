<template>
  <MRow :gutter="0">
    <MCol>
      <MRow>
        <MCol>
          <div class="flex !flex-1 !items-start">
            <slot name="header">
              <div class="text-neutral-light md-text-base flex flex-1">
                {{ t('option', 3) }}
                <small> ({{ t('drag_to_change_order', { field: t('option') }) }}) </small>
              </div>
            </slot>
            <ExportButton
              v-if="modelValue.length"
              class="ml-4"
              :button-text="t('export')"
              :header="t('export')"
              :file-name="exportName"
              :options="formatOptions"
              :allow-password-protected="false"
              :default-data="{ exportFormat: 'csv' }"
              :download-fn="handleExport"
            >
              <template v-slot:trigger>
                <a
                  class="text-neutral-light md-text-base !flex items-center hover:!text-primary"
                  :aria-label="t('export')"
                >
                  <MIcon name="file-export" class="mx-1" />
                  <span> {{ t('export') }} </span>
                </a>
              </template>
            </ExportButton>
          </div>
        </MCol>
      </MRow>
      <MRow class="mt-2">
        <VueDraggable
          v-model="localOptions"
          tag="div"
          class="flex flex-col w-full"
          group="options"
          :animation="150"
          @start="onDragStart"
          @end="onDragEnd"
        >
          <Option
            v-for="(option, index) in localOptions"
            :key="`option-${index}`"
            :model-value="option"
            :is-dragging="dragging"
            :check-duplicate="handleDuplicateCheck"
            @update:modelValue="handleUpdate($event, index)"
            @remove="handleRemove(option)"
          />
        </VueDraggable>
      </MRow>
      <MRow v-if="addOption">
        <MCol class="!px-0">
          <Option
            add-mode
            :check-duplicate="handleDuplicateCheck"
            @cancel="addOption = false"
            @update:modelValue="handleAdd"
          />
        </MCol>
      </MRow>
      <MRow class="mt-2">
        <MCol class="!px-0">
          <a
            v-if="!addOption"
            href="javascript:;"
            class="text-neutral-light md-text-base flex items-center hover:!text-primary"
            @click="addOption = true"
          >
            <MIcon name="plus-circle" class="mx-1" /> {{ t('add') }}
          </a>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { VueDraggable } from 'vue-draggable-plus'
import { move } from '@utils/arr'
import { useI18n } from '@/composables/useI18n'
import { buildExportBlob } from '@utils/file-download'
import Option from './option.vue'
import ExportButton from '@/modules/reports/components/export-button.vue'

defineOptions({
  name: 'OptionsPicker',
})

const props = defineProps({
  modelValue: {
    type: Array,
    required: true,
  },
  exportFileName: {
    type: String,
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()
const dragging = ref(false)
const addOption = ref(false)

const localOptions = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

const handleUpdate = (option, index) => {
  const newOptions = [...props.modelValue]
  newOptions[index] = option
  emit('update:modelValue', newOptions)
}

const handleRemove = (option) => {
  emit(
    'update:modelValue',
    props.modelValue.filter((f) => f !== option)
  )
}

const handleDuplicateCheck = (value, exclude) => {
  let occurences = 0
  props.modelValue
    .filter((f) => f !== exclude)
    .forEach((o) => {
      if (o === value) {
        occurences++
      }
    })
  return occurences > 0
}

const onDragStart = () => {
  dragging.value = true
}

const onDragEnd = () => {
  dragging.value = false
}

const handleAdd = (item) => {
  emit('update:modelValue', [...props.modelValue, item])
  addOption.value = false
}

const formatOptions = computed(() => [
  { text: t('csv'), value: 'csv' },
  { text: t('excel'), value: 'excel' },
])

// the field title is user-entered, so strip what filesystems reject
const exportName = computed(
  () => (props.exportFileName || '').replace(/[/\\:*?"<>|]/g, '_').trim() || 'options'
)

// ECM_001: one column of option values, in the configured drag order
const handleExport = (formData) =>
  buildExportBlob(
    [[t('option', 2)], ...props.modelValue.map((option) => [option])],
    formData.exportFormat
  )
</script>
