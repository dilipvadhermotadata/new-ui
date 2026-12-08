<template>
  <MPopover
    :key="renderCount"
    placement="bottomRight"
    :overlay-style="{ width: '300px' }"
    overlay-class-name="form-overlay"
    trigger="click"
    @update:open="handleOpenChange"
  >
    <template #trigger>
      <MButton variant="neutral-lighter" class="text-light" :shadow="false" shape="circle">
        <MTooltip placement="left">
          <template #trigger>
            <a
              :class="{
                'text-light': resource.compliance,
                'text-secondary-red': !resource.compliance,
              }"
            >
              <MIcon v-if="resource.compliance" class="text-light" name="bell" />
              <MIcon v-else class="text-secondary-red" name="bell-slash" />
            </a>
          </template>
          {{ tc('compliance_setting', 2) }}
        </MTooltip>
      </MButton>
    </template>

    <template #content>
      <h6>{{ tc('compliance_setting', 2) }}</h6>
      <FlotoForm @submit="handleFormSubmit">
        <FlotoFormItem :label="tc('enabled')">
          <MSwitch
            :model-value="formData.compliance"
            size="small"
            class="mr-2"
            @update:model-value="(v) => (formData.compliance = v)"
          />
        </FlotoFormItem>
        <FlotoFormItem
          v-model="formData.underUtilizationLimit"
          type="number"
          :placeholder="`${tc('under_utilization_limit')}`"
          :label="`${tc('under_utilization_limit')}`"
          :precision="0"
          :rules="{ numeric: true, max_value: formData.overUtilizationLimit || 100, min_value: 0 }"
        />
        <FlotoFormItem
          v-model="formData.overUtilizationLimit"
          type="number"
          :precision="0"
          :placeholder="`${tc('over_utilization_limit')}`"
          :label="`${tc('over_utilization_limit')}`"
          rules="numeric|max_value:100|min_value:1"
        />
        <template #submit>
          <div class="text-right">
            <MButton type="submit" :loading="processing">{{ t('update') }}</MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ComplianceSettingBtn' })

const props = defineProps({
  resource: { type: Object, required: true },
  updateApi: { type: Function, required: true },
})

const { t, tc } = useI18n()

const buildFormData = () => ({
  compliance: props.resource.compliance,
  underUtilizationLimit: props.resource.underUtilizationLimit,
  overUtilizationLimit: props.resource.overUtilizationLimit,
})

const formData = ref(buildFormData())
const processing = ref(false)
const renderCount = ref(1)

// Re-seed on every open so a draft abandoned via click-outside never resurfaces.
function handleOpenChange(open) {
  if (open) formData.value = buildFormData()
}

function handleFormSubmit() {
  processing.value = true
  props
    .updateApi(formData.value)
    .then(() => {
      processing.value = false
      renderCount.value = renderCount.value + 1
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
