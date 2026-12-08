<template>
  <div>
    <MPopover
      v-if="
        [constants.REQUEST, constants.CHANGE, constants.PROBLEM, constants.RELEASE].includes(
          moduleName
        ) &&
        (!supportPortalPrint || moduleName === constants.REQUEST)
      "
      ref="popoverRef"
      trigger="click"
      placement="bottomRight"
      :overlay-style="{ zIndex: 9990, minWidth: '300px' }"
      overlay-class-name="form-overlay"
      @show="handleOpen"
    >
      <!-- Trigger slot -->
      <template v-slot:trigger>
        <slot name="trigger">
          <div id="action-menu-child">
            <MIcon name="print" class="action-menu-icon" />
            <span class="ml-1 action-menu-text">
              {{ t('print') }}
            </span>
          </div>
        </slot>
      </template>

      <!-- Content slot -->
      <template v-slot:content>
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
                :service-catalog-id="serviceCatalogId"
                only-enabled-templates-allowed
                popover-placement="bottomRight"
                :allow-clear="false"
                :overlay-style="{ zIndex: 9999 }"
                :additional-filters="
                  moduleName === constants.REQUEST
                    ? { visibility: isPortalLogin ? 'support_portal' : 'technician_portal' }
                    : undefined
                "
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
                    class="!mr-2"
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

    <!-- Fallback link for support portal -->
    <FlotoDownloadLink
      v-else
      :file-name="`${resource.name}.pdf`"
      :url="supportPortalPrint ? printUrlForRequestSupportPortal : printUrl"
      :allow-background-download="supportPortalPrint ? false : true"
      class="!flex"
    >
      <template v-slot="{ downloading }">
        <MIcon v-if="!downloading" name="print" class="!action-menu-icon" />
        <span class="ml-1 !action-menu-text">
          {{ t('print') }}
        </span>
      </template>
    </FlotoDownloadLink>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePrintTemplatePopover } from '@/composables/usePrintTemplatePopover'
import { useAuthComputed } from '@/state/auth/helpers'
import { attachmentFileGenerationApi, attachmentDownloadApi } from '@/data/attachment'
import constants from '@/constants'
import PrintTemplatePicker from '@/components/data-picker/print-template-picker.vue'

defineOptions({
  name: 'Print',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  serviceCatalogId: { type: Number, default: 0 },
  supportPortalPrint: { type: Boolean, default: false },
})

const emit = defineEmits(['trigger'])

const { accessToken, isPortalLogin } = useAuthComputed()
const { t } = useI18n()

const printUrl = computed(() => {
  if (accessToken.value) {
    return `/analytics/download/print/${props.moduleName}/${props.resourceId}`
  }
  return undefined
})

const printUrlForRequestSupportPortal = computed(() => {
  if (accessToken.value) {
    return `/analytics/cportal/download/print/${props.moduleName}/${props.resourceId}`
  }
  return undefined
})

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
  buildUrl: (templateId) => {
    if (!accessToken.value) {
      return undefined
    }
    const base = isPortalLogin.value
      ? '/analytics/cportal/download/print/template'
      : '/analytics/download/print/template'
    return `${base}/${props.moduleName}/${props.resourceId}?templateId=${templateId}`
  },
  submit: (url) => {
    // Portal downloads stream the file client-side, so the name matters there.
    const apiFn = isPortalLogin.value ? attachmentDownloadApi : attachmentFileGenerationApi
    return apiFn(url, `${props.resource.name}.pdf`)
  },
})
</script>
