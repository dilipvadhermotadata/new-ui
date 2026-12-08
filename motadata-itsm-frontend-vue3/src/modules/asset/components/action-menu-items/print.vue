<template>
  <div>
    <MPopover
      ref="popoverRef"
      placement="bottomRight"
      :overlay-style="{ zIndex: 9990, minWidth: '300px' }"
      overlay-class-name="form-overlay"
      @show="handleOpen"
      trigger="click"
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
              <PrintTemplatePicker
                v-model="data.printTemplateId"
                :module-name="moduleName"
                mandatory
                as-input
                only-enabled-templates-allowed
                :allow-clear="false"
                :overlay-style="{ zIndex: 9999 }"
                :asset-type-id="isCmdb ? undefined : assetTypeId"
                :ci-type-id="isCmdb ? ciTypeId : undefined"
                @templates-loaded="handleTemplatesLoaded"
              />
              <p v-if="hasLoadedOptions && !hasEnabledTemplates" class="text-help text-ellipsis">
                {{ t('no_print_template_available') }}
              </p>
              <template v-slot:submit="{ submit }">
                <div class="flex justify-end mt-2">
                  <MButton
                    variant="primary"
                    :loading="processing"
                    :disabled="hasLoadedOptions && !hasEnabledTemplates"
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
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePrintTemplatePopover } from '@/composables/usePrintTemplatePopover'
import { useAuthComputed } from '@/state/auth/helpers'
import { attachmentFileGenerationApi } from '@/data/attachment'
import Constants from '@/constants'
import PrintTemplatePicker from '@/components/data-picker/print-template-picker.vue'

defineOptions({
  name: 'Print',
})

const props = defineProps({
  assetTypeId: { type: Number, default: undefined },
  ciTypeId: { type: Number, default: undefined },
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
})

const emit = defineEmits(['trigger'])

const { accessToken } = useAuthComputed()
const { t } = useI18n()

const isCmdb = computed(() => props.moduleName === Constants.CMDB)

const {
  popoverRef,
  data,
  processing,
  hasLoadedOptions,
  hasEnabledTemplates,
  printUrlForRequest,
  handleOpen,
  handleTemplatesLoaded,
  handleSubmit,
  hide,
} = usePrintTemplatePopover({
  emit,
  buildUrl: (templateId) =>
    accessToken.value
      ? `/analytics/download/print/template/${props.moduleName}/${props.resourceId}?templateId=${templateId}`
      : undefined,
  submit: (url) => attachmentFileGenerationApi(url),
})
</script>
