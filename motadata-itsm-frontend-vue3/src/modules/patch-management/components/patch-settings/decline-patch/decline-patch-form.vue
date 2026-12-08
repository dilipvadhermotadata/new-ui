<template>
  <div class="flex flex-col flex-1 px-2">
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="name-input"
          v-model="props.formData.name"
          :placeholder="t('name')"
          rules="required|short_text"
          :label="t('name')"
        />
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          id="description-input"
          v-model="props.formData.description"
          type="textarea"
          :rows="2"
          :placeholder="t('description')"
          rules="description"
          :label="t('description')"
        />
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          id="computer-groups-radio"
          :placeholder="tc('endpoint_group', 2)"
          :label="tc('endpoint_group', 2)"
        >
          <MRadioGroup
            v-model="props.formData.includeAllComuters"
            :options="includeComputerGroupOptions"
          />
        </FlotoFormItem>
      </MCol>
      <MCol v-if="!props.formData.includeAllComuters" :size="12">
        <FlotoFormItem
          id="computer-groups-picker"
          :model-value="props.formData.computerGroupIds"
          rules="required"
          :placeholder="tc('endpoint_group', 2)"
          :validation-label="tc('endpoint_group', 2)"
        >
          <ComputerGroupPicker v-model="props.formData.computerGroupIds" />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          id="os-platform-picker"
          :model-value="props.formData.platform"
          :placeholder="tc('os_platform')"
          :label="tc('os_platform')"
          rules="required"
        >
          <OsPlatformPicker
            v-model="props.formData.platform"
            as-input
            :disabled="props.formData.id"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          :model-value="props.formData.patchApplicationAndSeverityInfo"
          rules="required"
          :label="tc('application_patch', 2)"
        >
          <OsApplicationSelectionComponent
            ref="osApplicationSelectionRef"
            :model-value="props.formData.patchApplicationAndSeverityInfo"
            :platform-name="props.formData.platform"
            class="custom-line-heigth"
            @change="handleChange"
          />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </div>
</template>
<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ComputerGroupPicker from '@components/data-picker/computer-group-picker.vue'
import OsApplicationSelectionComponent from './os-application-selection.vue'
import OsPlatformPicker from '@components/data-picker/osplatform-picker.vue'

defineOptions({ name: 'DeclinePatchForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { t, tc, __tc } = useI18n()
const osApplicationSelectionRef = ref(null)

const includeComputerGroupOptions = [
  { text: tc('all_computer', 2), value: true },
  { text: __tc('specific_group', 2), value: false },
]

watch(
  () => props.formData.platform,
  () => {
    props.resetForm({ ...props.formData, patchApplicationAndSeverityInfo: [] })
    if (
      props.formData &&
      props.formData.patchApplicationAndSeverityInfo &&
      props.formData.patchApplicationAndSeverityInfo.length
    ) {
      osApplicationSelectionRef.value.refresh()
    }
  }
)

function handleChange(change) {
  props.resetForm({ ...props.formData, patchApplicationAndSeverityInfo: change })
}
</script>

<style lang="less" scoped>
.custom-line-heigth {
  line-height: 20px !important;
}
</style>
