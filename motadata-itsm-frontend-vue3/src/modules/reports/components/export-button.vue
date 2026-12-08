<template>
  <MPopover
    transition-name="slide-up"
    overlay-class-name="popover-overlay"
    :overlay-style="overlayStyle"
    placement="bottomRight"
    trigger="click"
    v-model:open="isOpen"
    @show="handleShow"
    @hide="handleHide"
  >
    <template #trigger>
      <slot name="trigger">
        <MButton variant="neutral-lighter" :shadow="false" class="pl-3 pr-0 !flex items-center">
          {{ buttonText }}
          <MIcon class="mx-1" size="lg" name="chevron-down" />
        </MButton>
      </slot>
    </template>
    <template #content>
      <!-- <div
        class="flex-1 overflow-hidden"
        role="dialog"
        :aria-label="header"
        aria-modal="true"
      >
        <MCol class="p-4"> -->
      <div class="p-3">
        <!-- `modes` swaps the heading for tabs (the report detail's Download | Email). -->
        <MTab v-if="hasModes" v-model:activeKey="activeMode" size="small" class="mb-2">
          <MTabPane v-for="m in modes" :key="m.key">
            <template #tab>{{ m.text }}</template>
          </MTabPane>
        </MTab>
        <h5 v-else class="text-primary mb-0">{{ header }}</h5>
        <FlotoForm ref="formRef" class="min-h-0 flex flex-col" @submit="handleFormSubmit">
          <FlotoFormItem
            v-if="showEmails"
            :label="t('email_plural', 2)"
            rules="required|min:1"
            v-model="formData.emails"
          >
            <FlotoTagsPicker v-model="formData.emails" type="email" />
          </FlotoFormItem>

          <FlotoFormItem
            v-if="showEmails"
            id="email-subject"
            v-model="formData.emailSubject"
            :label="t('email_subject')"
            :placeholder="t('email_subject')"
            rules="max:255"
          />
          <FlotoFormItem v-if="showEmails" id="email-description" :label="t('email_content')">
            <!-- TFS-51027: cap the height so long content scrolls inside instead of growing the form. -->
            <!-- TFS-51028: lazy blocks stayed unpainted after the popover moved on resize (content looked lost). -->
            <FlotoRichEditor
              v-model="formData.emailDescription"
              :affix-toolbar="false"
              :max-height="300"
              :lazy-block="false"
            />
          </FlotoFormItem>

          <FlotoFormItem v-if="currentOptions.length" :label="t('format', 2)">
            <ExportFormat
              :value="formData.exportFormat"
              :options="currentOptions"
              @change="formData.exportFormat = $event"
            />
          </FlotoFormItem>

          <FlotoFormItem v-if="showAttachment" :label="__t('export_report')">
            <MRadioGroup v-model="formData.type" :options="attachmentOptions" />
          </FlotoFormItem>

          <template
            v-if="
              ['pdf', 'excel', 'word'].includes(formData.exportFormat) && allowPasswordProtected
            "
          >
            <FlotoFormItem id="enabled-switch" :label="t('password_protected')">
              <MSwitch
                :checked="formData.enabled"
                @change="formData.enabled = $event"
                size="small"
                class="mr-2"
              />
            </FlotoFormItem>
            <PasswordInput
              v-if="formData.enabled"
              v-model="formData.protectedPassword"
              :validation-label="`${tc('attachment_password')}`"
              :rules="{ required: !attachmentPassword }"
              :label="`${tc('attachment_password')}`"
              :placeholder="`${tc('attachment_password')}`"
              :enabled-encryption="false"
              class="mb-2"
            >
              <template #prefix><MIcon name="unlock-alt" /></template>
            </PasswordInput>
            <span v-if="attachmentPassword && formData.enabled" class="md-text-xs mb-2">
              {{ tc('attachment_password_info') }}
            </span>
          </template>

          <template #submit>
            <MDivider />
            <div class="flex justify-end">
              <MButton type="submit" :loading="processing">{{ submitText }}</MButton>
              <MButton class="!mx-1" variant="default" @click="cancel">{{ t('cancel') }}</MButton>
            </div>
          </template>
        </FlotoForm>
      </div>
      <!-- </MCol>
      </div> -->
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, defineProps, inject, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Moment from 'moment'
import ExportFormat from '@/components/export-format.vue'
import PasswordInput from '@/components/password-input.vue'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { handleStoreFocus, handleHidePopOver } from '@/utils/focus'
import { generateId } from '@/utils/id'
import {
  getDefaultEmailSubject,
  getDefaultEmailDescription,
  swapDefaultEmailDescription,
} from '@/data/report-email-defaults'

defineOptions({
  name: 'ExportButton',
})

const props = defineProps({
  buttonText: { type: String, required: true },
  header: { type: String, required: true },
  fileName: { type: String, default: 'Download' },
  options: { type: Array, default: undefined },
  defaultData: { type: Object, default: () => ({}) },
  downloadFn: { type: Function, default: undefined },
  takeEmails: { type: Boolean, default: false },
  takeAttachment: { type: Boolean, default: false },
  allowPasswordProtected: { type: Boolean, default: true },
  /** Tabbed modes `{ key, text, takeEmails?, takeAttachment?, submitText?, downloadFn? }[]`;
   *  the active mode's flags override the props of the same name. */
  modes: { type: Array, default: undefined },
  emailDefaults: { type: Object, default: undefined },
})

const emit = defineEmits(['submit'])

const { t, tc, __t } = useI18n()
const { attachmentPassword } = usePreferenceComputed()

const formRef = ref(null)
const processing = ref(false)
const guid = generateId()
const popupContext = inject('popupContext', null)
const initialFocusedElement = ref(null)
const isOpen = ref(false)

const DEFAULT_EXPORT_TYPE = 'attachment'

const getDefaultFormData = () => ({
  emails: [],
  exportFormat: 'pdf',
  type: DEFAULT_EXPORT_TYPE,
  enabled: false,
  protectedPassword: '',
  ...(showEmails.value && props.emailDefaults
    ? {
        emailSubject:
          props.emailDefaults.subject ||
          getDefaultEmailSubject(props.emailDefaults.kind, props.emailDefaults.name),
        emailDescription:
          props.emailDefaults.description ||
          getDefaultEmailDescription(
            props.emailDefaults.kind,
            props.emailDefaults.name,
            DEFAULT_EXPORT_TYPE
          ),
      }
    : {}),
  ...(props.defaultData || {}),
})

const hasModes = computed(() => Boolean(props.modes && props.modes.length))
const activeMode = ref(props.modes?.[0]?.key)
const currentMode = computed(() =>
  hasModes.value ? props.modes.find((m) => m.key === activeMode.value) || props.modes[0] : null
)

// A mode's own flags win; without modes these are just the props.
const showEmails = computed(() =>
  currentMode.value ? Boolean(currentMode.value.takeEmails) : props.takeEmails
)
const showAttachment = computed(() =>
  currentMode.value ? Boolean(currentMode.value.takeAttachment) : props.takeAttachment
)
const submitText = computed(() => currentMode.value?.submitText || props.buttonText)

// Below the mode computeds: the defaults depend on whether the active mode takes emails.
const formData = ref(getDefaultFormData())

// Watch isOpen to reset form when popover opens (since @show event may not fire when v-model:open is used)
watch(isOpen, (newValue) => {
  if (newValue) {
    formData.value = getDefaultFormData()
    if (hasModes.value) activeMode.value = props.modes[0].key
  }
})

// Don't carry one tab's half-filled input into the other tab's submit.
watch(activeMode, () => {
  formData.value = getDefaultFormData()
})

// Swaps the attachment/link wording only while the body is still an untouched default.
watch(
  () => formData.value.type,
  (newType, oldType) => {
    if (!showEmails.value || !props.emailDefaults) {
      return
    }
    const { kind, name } = props.emailDefaults
    formData.value.emailDescription = swapDefaultEmailDescription(
      formData.value.emailDescription,
      kind,
      name,
      oldType,
      newType
    )
  }
)

// 350px cannot fit the rich editor's toolbar, so the email variant needs more room.
const overlayStyle = computed(() => ({ width: showEmails.value ? '520px' : '350px' }))

const extensionMap = { pdf: 'pdf', excel: 'xlsx', csv: 'csv', word: 'docx' }

const currentOptions = computed(() =>
  props.options
    ? props.options
    : [
        { text: t('pdf'), value: 'pdf' },
        { text: t('excel'), value: 'excel' },
        { text: t('csv'), value: 'csv' },
        { text: t('word'), value: 'word' },
      ]
)

const attachmentOptions = computed(() => [
  { text: __t('attachment'), value: 'attachment' },
  { text: __t('attachment_link'), value: 'link' },
])

function handleShow() {
  formData.value = getDefaultFormData()
  initialFocusedElement.value = document.activeElement
  if (popupContext) {
    const popoverKey = `popover-${guid}`
    const globalObj = {
      popupContext,
      $refs: {
        formRef,
        [popoverKey]: { hide: () => (isOpen.value = false) },
      },
      initialFocusedElement: initialFocusedElement.value,
    }
    handleStoreFocus(globalObj, guid, 'formRef')
  }
}

function handleHide() {
  if (popupContext) {
    const popoverKey = `popover-${guid}`
    const globalObj = {
      popupContext,
      $refs: { [popoverKey]: { hide: () => (isOpen.value = false) } },
      initialFocusedElement: initialFocusedElement.value,
    }
    handleHidePopOver(globalObj, guid)
  } else {
    isOpen.value = false
  }
}

async function handleFormSubmit() {
  const ext = extensionMap[formData.value.exportFormat]
  const downloadFn = currentMode.value ? currentMode.value.downloadFn : props.downloadFn
  if (downloadFn) {
    processing.value = true
    try {
      const result = await downloadFn(formData.value, ext)

      if (
        result instanceof Blob ||
        (result && result.type && typeof result.arrayBuffer === 'function')
      ) {
        // Portal mode: direct blob download
        const FS = await import('file-saver')
        FS.saveAs(result, `${props.fileName}_${Moment().format('D-M-YYYY_H-m-s_a')}.${ext}`)
      } else if (typeof result === 'string') {
        // Non-portal mode: tracking ID received, file will be available for download later
        // The success notification is already shown by downloadApi
      } else {
        console.error('[ExportButton] Unexpected response type:', typeof result, result)
      }
      cancel()
    } catch (e) {
      console.error('[ExportButton] downloadFn failed:', e)
      cancel()
    } finally {
      processing.value = false
    }
  } else {
    // No downloadFn: the parent handles it; the mode key says which tab submitted.
    emit('submit', formData.value, ext, currentMode.value?.key)
    setTimeout(() => {
      cancel()
    })
  }
}

function cancel() {
  handleHide()
}
</script>
