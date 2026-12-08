<template>
  <div>
    <MPopover
      ref="popoverRef"
      placement="bottomRight"
      :overlay-style="{ zIndex: 9990, minWidth: '300px' }"
      overlay-class-name="form-overlay"
      @show="handleOpen"
    >
      <template #trigger>
        <slot name="trigger">
          <div id="action-menu-child">
            <MIcon name="print" class="action-menu-icon" />
            <span class="ml-1 action-menu-text">
              {{ t('print') }}
            </span>
          </div>
        </slot>
      </template>
      <template #content>
        <MRow :gutter="0">
          <MCol>
            <MRow>
              <MCol>
                <h6 class="text-primary">
                  <slot name="heading">
                    {{ `${t('select_print_template')}` }}
                  </slot>
                </h6>
              </MCol>
            </MRow>
            <FlotoForm layout="vertical" @submit="handleSubmit">
              <FlotoFormItem
                rules="required|nonzero"
                :validation-label="`${t('print_template')}`"
                v-model="data.printTemplateId"
              >
                <PrintTemplatePicker
                  v-model="data.printTemplateId"
                  :module-name="`${moduleName}/${resource.movementType}`"
                  mandatory
                  as-input
                  only-enabled-templates-allowed
                  :allow-clear="false"
                  :overlay-style="{ zIndex: 9999 }"
                  :additional-filters="additionalFilters"
                />
              </FlotoFormItem>
              <template #submit="{ submit }">
                <div class="flex justify-end mt-2">
                  <MButton
                    variant="primary"
                    :loading="processing"
                    rounded
                    class="mr-2"
                    @click="submit"
                  >
                    {{ t('print') }}
                  </MButton>
                  <MButton variant="default" rounded @click="hide">
                    {{ t('cancel') }}
                  </MButton>
                </div>
              </template>
            </FlotoForm>
          </MCol>
        </MRow>
      </template>
    </MPopover>
  </div>
</template>

<script setup>
import PrintTemplatePicker from '@/components/data-picker/print-template-picker.vue'
import { useI18n } from '@/composables/useI18n'
import { attachmentFileGenerationApi } from '@/data/attachment'
import { useAuthComputed } from '@/state/auth/helpers'
import { computed, reactive, ref } from 'vue'

defineOptions({
  name: 'Print',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
})

const emit = defineEmits(['trigger', 'done'])

// Composables
const { accessToken } = useAuthComputed()
const { t, tc } = useI18n()

// Reactive state
const data = reactive({
  printTemplateId: 0,
})
const processing = ref(false)
const popoverRef = ref(null)

// Computed properties
const additionalFilters = computed(() => {
  return {
    assetTypeId: props.resource.assetTypeId,
  }
})

const printUrlForRequest = computed(() => {
  if (accessToken.value) {
    return `/analytics/download/print/template/${props.moduleName}/${[
      props.resourceId,
    ]}?templateId=${data.printTemplateId}&`
  }
  return undefined
})

// Methods
const handleOpen = () => {
  data.printTemplateId = 0
}

const handleSubmit = () => {
  processing.value = true
  if (printUrlForRequest.value) {
    return attachmentFileGenerationApi(printUrlForRequest.value)
      .then(() => {
        hide()
        emit('trigger')
      })
      .catch(() => {
        processing.value = false
      })
  }
}

const hide = () => {
  popoverRef.value && popoverRef.value.hide()
  data.printTemplateId = 0
  processing.value = false
  emit('trigger')
}
</script>
