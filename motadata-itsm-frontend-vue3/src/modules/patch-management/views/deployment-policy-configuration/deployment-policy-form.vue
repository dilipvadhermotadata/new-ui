<template>
  <div class="flex flex-col flex-1 px-2">
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="name-input"
          v-model="formData.name"
          :disabled="disabled"
          :placeholder="t('name')"
          rules="required|short_text"
          :label="t('name')"
        />
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          id="description-input"
          v-model="formData.description"
          :disabled="disabled"
          :placeholder="t('description')"
          rules="max:4000"
          :label="t('description')"
          type="textarea"
          :rows="4"
        />
      </MCol>
      <MCol :size="12">
        <FlotoFormItem id="initial-deployment-on" :label="tc('initial_deployment_on')">
          <MRadioGroup
            v-model="formData.initiatePolicy"
            :disabled="disabled"
            :options="initiatePolicyOptions"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.initiatePolicy === 'on_next_cycle'" :size="12">
        <FlotoFormItem
          id="deployment-days-picker"
          v-model="formData.deploymentDays"
          :label="`${tc('deployment_day', 2)}`"
          rules="required"
        >
          <FlotoDropdownPicker
            v-model="formData.deploymentDays"
            :disabled="disabled"
            as-input
            multiple
            :allow-clear="false"
            :placeholder="`${tc('deployment_day', 2)}`"
            :options="deploymentDaysOptions"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.initiatePolicy === 'on_next_cycle'" :size="12">
        <FlotoFormItem :label="t('deployment_time_from_to')">
          <div class="flex items-center">
            <div class="flex-1">
              <FlotoFormItem
                id="from-time-picker"
                v-model="formData.fromTime"
                vid="from-time"
                rules="required"
                :validation-label="t('deployment_time')"
              >
                <FlotoTimePicker
                  v-model="formData.fromTime"
                  :disabled="disabled"
                  @change="handleChange({ fromTime: $event })"
                />
              </FlotoFormItem>
            </div>
            <div class="text-center px-2 mb-4">
              {{ t('to') }}
            </div>
            <div class="flex-1">
              <FlotoFormItem
                id="to-time-picker"
                v-model="formData.toTime"
                vid="to-time"
                :rules="{
                  required: true,
                  minDifferenceTime: [formData.fromTime, 120],
                }"
                :validation-label="t('deployment_time')"
              >
                <FlotoTimePicker
                  :model-value="formData.toTime"
                  :disabled="disabled"
                  style="width: 100%"
                  @change="handleChange({ toTime: $event })"
                />
              </FlotoFormItem>
            </div>
          </div>
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem id="reboot-policy" :label="`${t('reboot_policy')}`">
          <MRadioGroup
            v-model="formData.rebootPolicy"
            :disabled="disabled"
            :options="rebootPolicyOptions"
          />
        </FlotoFormItem>
      </MCol>
      <MCol
        v-if="formData.rebootPolicy === 'shutdown' || formData.rebootPolicy === 'reboot'"
        :size="12"
      >
        <FlotoFormItem id="skip-reboot-shutdown-ifnot-required">
          <MCheckbox
            :checked="formData.skipRebootPlolicyIfNotRequired"
            :disabled="disabled"
            @change="(val) => (formData.skipRebootPlolicyIfNotRequired = val)"
          >
            {{ tc('skip_reboot_shutdown_ifnot_required') }}
          </MCheckbox>
        </FlotoFormItem>
      </MCol>
      <MCol>
        <FlotoFormItem
          :label="`${tc('stop_system_reboot_shutdown_while_install_uninstall_process_running')}`"
        >
          <MSwitch
            id="stop-system-reboot-shutdown"
            :checked="formData.stopRebootOrShutDownWhileInstalling"
            size="small"
            :disabled="disabled"
            @change="(val) => (formData.stopRebootOrShutDownWhileInstalling = val)"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem :label="`${t('show_notification')}`">
          <MSwitch
            id="show-notification"
            :checked="formData.showNotification"
            size="small"
            :disabled="disabled"
            @change="(val) => (formData.showNotification = val)"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.showNotification" :size="6">
        <FlotoFormItem
          id="notification-title-input"
          v-model="formData.notificationTitle"
          vid="notificationTitle"
          :disabled="disabled"
          :placeholder="t('title')"
          rules="required|short_text"
          :label="t('title')"
        />
      </MCol>
      <MCol v-if="formData.showNotification" :size="12">
        <FlotoFormItem
          id="notification-message-input"
          v-model="formData.notificationMessage"
          vid="notificationMessage"
          :disabled="disabled"
          :placeholder="tc('message')"
          rules="required|min:1|max:255"
          :label="tc('message')"
        />
      </MCol>
      <MCol v-if="formData.showNotification" :size="12">
        <FlotoFormItem id="allow-to-skip-deployment">
          <MCheckbox
            :checked="formData.allowToSkipDeployment"
            :disabled="disabled"
            @change="(val) => (formData.allowToSkipDeployment = val)"
          >
            {{ tc('allow_to_skip_deployment') }}
          </MCheckbox>
        </FlotoFormItem>
      </MCol>
      <MCol v-if="formData.showNotification && formData.allowToSkipDeployment" :size="6">
        <FlotoFormItem
          id="force-deployment-input"
          v-model="formData.forceDeploymentDays"
          :disabled="disabled"
          :label="tc('force_deployment')"
          rules="min_value:0|max_value:5"
          type="number"
          :precision="0"
        />
      </MCol>
      <template v-if="['shutdown', 'reboot'].indexOf(formData.rebootPolicy) >= 0">
        <MCol :size="12">
          <FlotoFormItem :label="`${tc('show_reboot_shutdown_notification')}`">
            <MSwitch
              id="show-reboot-shutdown-notification"
              :checked="formData.enableRebootNotification"
              @change="(val) => (formData.enableRebootNotification = val)"
              size="small"
              :disabled="disabled"
            />
          </FlotoFormItem>
        </MCol>
        <template v-if="formData.enableRebootNotification">
          <MCol :size="6">
            <FlotoFormItem
              id="reboot-notification-title-input"
              v-model="formData.rebootNotificationTitle"
              vid="rebootNotificationTitle"
              :disabled="disabled"
              :placeholder="t('title')"
              rules="required|short_text"
              :label="t('title')"
            />
          </MCol>
          <MCol :size="12">
            <FlotoFormItem
              id="reboot-notification-message-input"
              v-model="formData.rebootNotificationMessage"
              vid="rebootNotificationMessage"
              :disabled="disabled"
              :placeholder="tc('message')"
              rules="required|min:1|max:255"
              :label="tc('message')"
            />
          </MCol>
          <MCol :size="12">
            <FlotoFormItem :label="`${__tc('allow_user_to_postpone_reboot')}`">
              <MSwitch
                id="allow-user-to-postpone-boot"
                :checked="formData.allowUserToPostpone"
                size="small"
                :disabled="disabled"
                @change="(val) => (formData.allowUserToPostpone = val)"
              />
            </FlotoFormItem>
          </MCol>
          <MCol v-if="formData.allowUserToPostpone" :size="6">
            <FlotoFormItem
              id="max-postpone-count"
              v-model="formData.maxPostponeCount"
              :label="t('allow_user_to_postpone_up_to')"
            >
              <FlotoDropdownPicker
                v-model="formData.maxPostponeCount"
                :options="maxPostponeCountOptions"
                :disabled="disabled"
                as-input
              />
            </FlotoFormItem>
          </MCol>
          <MCol v-if="formData.allowUserToPostpone" :size="12">
            <FlotoFormItem
              id="allowed-postpone-intervals"
              :label="`${__tc('allowed_postpone_intervals')}`"
            >
              <TimeFramSetInput v-model="formData.timeFrameSet" />
            </FlotoFormItem>
          </MCol>
        </template>
      </template>
    </MRow>
  </div>
</template>
<script setup>
import { computed } from 'vue'
import { deploymentDaysOptions as getDeploymentDaysOptions } from '@modules/patch-management/helpers/utils'
import TimeFramSetInput from './time-fram-set-input.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'DeploymentPolicyForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  disabled: { type: Boolean, default: false },
})

const { tc, t, __tc } = useI18n()

const deploymentDaysOptions = getDeploymentDaysOptions()

const initiatePolicyOptions = computed(() => [
  { text: tc('system_start_up'), value: 'system_startup' },
  { text: tc('on_next_cycle'), value: 'on_next_cycle' },
])

// AIDEV-NOTE: 0 is what policies saved before the count existed hold; the agent treats it as no limit.
const maxPostponeCountOptions = computed(() => [
  { text: t('unlimited'), key: 0 },
  ...[1, 2, 3, 4, 5, 10].map((count) => ({ text: String(count), key: count })),
])

const rebootPolicyOptions = computed(() => [
  { text: tc('reboot'), value: 'reboot' },
  { text: tc('shutdown'), value: 'shutdown' },
  { text: tc('do_nothing'), value: 'do_nothing' },
])

function handleChange(change) {
  if ('fromTime' in change) {
    change = { ...change, toTime: undefined }
  }
  props.resetForm({
    ...props.formData,
    ...change,
  })
}
</script>
