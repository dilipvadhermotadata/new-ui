<template>
  <MPopover
    placement="bottomRight"
    :overlay-style="{ width: '360px' }"
    overlay-class-name="form-overlay"
    trigger="click"
  >
    <template #trigger>
      <MButton
        variant="neutral-lighter"
        :shadow="false"
        shape="circle"
        :aria-label="t('expiry_reminder')"
      >
        <MTooltip placement="bottom">
          <template #trigger>
            <MIcon name="bell" size="md" />
          </template>
          {{ t('expiry_reminder') }}
        </MTooltip>
      </MButton>
    </template>

    <template #content="{ hide }">
      <!-- The technician picker's dropdown mounts in here: appended to body it
           reads as an outside click and closes this popover. -->
      <div ref="contentRef">
        <h6>{{ t('expiry_reminder') }}</h6>
        <FlotoForm layout="vertical" @submit="handleSubmit(hide)">
          <FlotoFormItem :label="tc('email_plural', 2)">
            <FlotoTagsPicker v-model="formData.notifyEmails" :disabled="isDisabled" type="email" />
          </FlotoFormItem>
          <FlotoFormItem :label="tc('technician')">
            <FlotoTechnicianPicker
              v-model="formData.userIds"
              :disabled="isDisabled"
              :get-popup-container="getPopupContainer"
              as-input
              multiple
            />
          </FlotoFormItem>
          <MRow>
            <MCol :size="6">
              <FlotoFormItem
                v-model="formData.notifyBeforeDays"
                rules="min_value:1|max_value:999"
                :label="tc('notify_before_days')"
              >
                <MInputNumber
                  v-model="formData.notifyBeforeDays"
                  :disabled="isDisabled"
                  type="number"
                  :precision="0"
                  :min="0"
                />
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                v-model="formData.notifyReminderDays"
                :precision="0"
                :disabled="isDisabled"
                type="number"
                :placeholder="t('notify_reminder_days')"
                :label="t('notify_reminder_days')"
                :rules="{
                  // eslint-disable-next-line
                  min_value: 1,
                  // eslint-disable-next-line
                  max_value: formData.notifyBeforeDays,
                }"
              />
            </MCol>
          </MRow>
          <template #submit>
            <div class="flex justify-end gap-2 mt-1">
              <MButton variant="default" @click="handleCancel(hide)">
                {{ t('cancel') }}
              </MButton>
              <MButton :disabled="isDisabled" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
            </div>
          </template>
        </FlotoForm>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import Pick from 'lodash/pick'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'

// The legacy Expiry Reminder tab, now behind the header bell as the prototype
// has it — same fields, same rules, same save.
defineOptions({ name: 'ExpiryReminderBtn' })

const { tc, t } = useI18n()

const props = defineProps({
  updateApi: { type: Function, required: true },
  resource: {
    type: Object,
    default() {
      return {}
    },
  },
})

const processing = ref(false)
const contentRef = ref(null)

const getPopupContainer = () => contentRef.value || document.body

const defaultData = computed(() =>
  Pick(props.resource, ['userIds', 'notifyEmails', 'notifyBeforeDays', 'notifyReminderDays'])
)

const formData = ref(CloneDeep(defaultData.value))

// Reminders only make sense while the contract can still expire.
const isDisabled = computed(() => {
  return ['not_started', 'active'].indexOf(props.resource.contractStatus) === -1
})

watch(
  defaultData,
  () => {
    formData.value = CloneDeep(defaultData.value)
  },
  { immediate: true }
)

function handleSubmit(hide) {
  processing.value = true
  return props
    .updateApi(formData.value)
    .then(() => hide?.())
    .finally(() => (processing.value = false))
}

function handleCancel(hide) {
  formData.value = CloneDeep(defaultData.value)
  hide?.()
}
</script>
