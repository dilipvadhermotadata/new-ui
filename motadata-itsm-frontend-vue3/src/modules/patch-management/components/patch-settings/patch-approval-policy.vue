<template>
  <FlotoContentLoader>
    <MRow>
      <MCol :size="6">
        <FlotoForm layout="vertical" @submit="handleSubmit">
          <MRow>
            <MCol :size="12">
              <FlotoFormItem id="patch-approval-policy" :label="tc('patch_approval_policy')">
                <MRadioGroup v-model="formData.approvalType" class="flex flex-col gap-2 mt-4">
                  <MRadio
                    v-for="opt in patchApprovalPolicyOptions"
                    :key="opt.value"
                    :value="opt.value"
                  >
                    {{ opt.text }}
                  </MRadio>
                </MRadioGroup>
              </FlotoFormItem>
            </MCol>
            <MCol :size="6">
              <FlotoFormItem
                v-if="formData.approvalType === 'few_patches_will_approved_by_test'"
                id="time-input"
                :model-value="formData.recurringStartHour"
                rules="required"
                :label="tc('time', { type: '' })"
                style="width: 100%"
              >
                <HourInput v-model="formData.recurringStartHour" />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MDivider />
          <template v-slot:submit>
            <div class="flex justify-end">
              <MButton id="update-btn" type="submit" :loading="processing">
                {{ t('update') }}
              </MButton>
              <FlotoLink id="cancel-btn" :to="getModuleRoute('admin')" as-button variant="default">
                {{ t('cancel') }}
              </FlotoLink>
            </div>
          </template>
        </FlotoForm>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import HourInput from '@components/schedule/hour-input.vue'

defineOptions({ name: 'PatchApprovalPolicy' })

const props = defineProps({
  defaultValue: { type: Object, required: true },
  saveFn: { type: Function, required: true },
})

const { t, tc, __t } = useI18n()
const { getModuleRoute } = useModules()

const patchApprovalPolicyOptions = [
  { text: tc('pre_approved'), value: 'all_patches_pre_approved' },
  { text: __t('manually_approve'), value: 'all_patches_will_manually_approved' },
  { text: __t('test_and_approve'), value: 'few_patches_will_approved_by_test' },
]

const processing = ref(false)
const formData = reactive({ ...props.defaultValue })

// The parent fetches the policy after mount, so landing directly on this tab
// mounts us with an empty defaultValue — re-sync once it arrives.
watch(
  () => props.defaultValue,
  (value) => Object.assign(formData, value),
  { deep: true }
)

function handleSubmit() {
  processing.value = true
  props.saveFn(formData).finally(() => (processing.value = false))
}
</script>
