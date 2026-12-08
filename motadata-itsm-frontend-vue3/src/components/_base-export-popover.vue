<template>
  <MPopover
    v-model:open="isOpen"
    placement="bottomRight"
    trigger="click"
    overlay-class-name="popover-overlay"
    :overlay-style="{ width: '400px' }"
  >
    <template #trigger>
      <slot name="trigger" />
    </template>
    <template #content>
      <div class="p-3">
        <h5 class="mb-1 text-regular">{{ title || tc('export') }}</h5>
        <MTab v-model:activeKey="tab" size="small" class="mb-3">
          <MTabPane key="download" :tab="tc('download')" />
          <MTabPane key="export" :tab="tc('export')" />
        </MTab>

        <FlotoForm ref="formRef" @submit="handleSubmit">
          <!-- Download hands the file straight back; Export mails it, so it needs recipients. -->
          <FlotoFormItem
            v-if="isEmailing"
            v-model="form.emails"
            :label="t('email_plural', 2)"
            rules="required|min:1"
          >
            <FlotoTagsPicker v-model="form.emails" type="email" />
          </FlotoFormItem>

          <FlotoFormItem v-else :label="t('format', 2)">
            <MRadioGroup v-model:modelValue="form.format" as-button :options="formatOptions">
              <template #option="{ option }">
                <span class="inline-flex items-center gap-1.5">
                  <MIcon :name="option.icon" size="sm" />
                  {{ option.text }}
                </span>
              </template>
            </MRadioGroup>
          </FlotoFormItem>

          <!-- Only a PDF can carry a password; an image has nothing to encrypt. -->
          <template v-if="canProtect">
            <div class="flex items-start gap-3 mb-2">
              <div class="flex-1">
                <div class="text-body font-medium text-regular">
                  {{ t('password_protected') }}
                </div>
                <div class="text-xs text-muted">
                  {{ t('password_protected_hint') }}
                </div>
              </div>
              <MSwitch :checked="form.enabled" size="small" @change="form.enabled = $event" />
            </div>
            <PasswordInput
              v-if="form.enabled"
              v-model="form.protectedPassword"
              :validation-label="tc('attachment_password')"
              :rules="{ required: !attachmentPassword }"
              :label="tc('attachment_password')"
              :placeholder="tc('attachment_password')"
              :enabled-encryption="false"
              class="mb-2"
            >
              <template #prefix><MIcon name="unlock-alt" /></template>
            </PasswordInput>
            <span v-if="attachmentPassword && form.enabled" class="md-text-xs mb-2">
              {{ tc('attachment_password_info') }}
            </span>
          </template>

          <template #submit>
            <MDivider />
            <div class="flex justify-end gap-2">
              <MButton variant="default" @click="hide">{{ t('cancel') }}</MButton>
              <MButton type="submit" :loading="processing">
                <MIcon :name="isEmailing ? 'file-export' : 'download'" size="sm" class="mr-1.5" />
                {{ isEmailing ? tc('export') : tc('download') }}
              </MButton>
            </div>
          </template>
        </FlotoForm>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed } from '@/state/preference/helpers'
import PasswordInput from '@/components/password-input.vue'

defineOptions({ name: 'FlotoExportPopover' })

const props = defineProps({
  title: { type: String, default: '' },
  // resolves once the file has been generated for download
  downloadFn: { type: Function, required: true },
  // resolves once the item has been queued for mailing
  exportFn: { type: Function, required: true },
  // { text, value, icon }; an `image` value is handed back via @download-image
  formats: { type: Array, default: undefined },
})

// the image is captured from the live DOM by the caller, not produced here
const emit = defineEmits(['download-image'])

const { t, tc } = useI18n()
const { attachmentPassword } = usePreferenceComputed()

const isOpen = ref(false)
const tab = ref('download')
const processing = ref(false)
const formRef = ref(null)

const formatOptions = computed(
  () =>
    props.formats || [
      { text: t('image'), value: 'image', icon: 'image' },
      { text: t('pdf'), value: 'pdf', icon: 'file-pdf' },
    ]
)

const defaultForm = () => ({
  format: formatOptions.value.at(-1)?.value,
  emails: [],
  enabled: false,
  protectedPassword: '',
})

const form = ref(defaultForm())

const isEmailing = computed(() => tab.value === 'export')
const canProtect = computed(() => isEmailing.value || form.value.format === 'pdf')

const hide = () => {
  isOpen.value = false
}

// A stale form is worse than an empty one — a reopened panel should not still hold the
// last run's recipients or password.
watch(isOpen, (open) => {
  if (open) form.value = defaultForm()
})

const handleSubmit = () => {
  if (!isEmailing.value && form.value.format === 'image') {
    emit('download-image')
    hide()
    return
  }
  processing.value = true
  const run = isEmailing.value ? props.exportFn : props.downloadFn
  return Promise.resolve(run({ ...form.value }))
    .then(hide)
    .finally(() => {
      processing.value = false
    })
}

defineExpose({
  show: (activeTab = 'download') => {
    tab.value = activeTab
    isOpen.value = true
  },
})
</script>
