<template>
  <div v-if="modelValue.assetTypeId" class="flex flex-col flex-1">
    <MRow :gutter="0">
      <MCol :size="12">
        <MRow :gutter="0">
          <MCol class="mx-2">
            <FlotoFormItem id="enable-automation-switch" :label="tc('auto_assignment')">
              <MSwitch v-model="modelValue.enableAutomation" :disabled="disabled" size="small" />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
      <template v-if="modelValue.enableAutomation">
        <MCol :size="12">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <FlotoFormItem :label="tc('condition', 2)">
                <template v-if="disabled && !modelValue.qualifications.groups.length">
                  <span>---</span>
                </template>
                <FlotoContentLoader v-else :loading="false">
                  <QualificationList
                    ref="qualificationListRef"
                    v-model="modelValue.qualifications"
                    :disabled="disabled"
                    :module-name="constants.ASSET"
                    :operators="modelValue.qualifications.operators"
                    :qualification-options="qualificationOptions"
                  />
                </FlotoContentLoader>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="12">
          <MRow :gutter="0">
            <MCol class="mx-2">
              <h5>{{ tc('excluded_asset', 2) }}</h5>
              <MDivider class="mt-0" />
            </MCol>
          </MRow>
        </MCol>
        <MCol :size="12" class="mb-4">
          <MRow :gutter="0">
            <MCol class="mx-2 target-container">
              <FlotoFormItem id="execlude-asset-ids-input" :label="tc('excluded_asset', 2)">
                <div
                  class="flex flex-1 flex-col min-h-0"
                  :style="{ height: `${assetTableHeight}px` }"
                >
                  <ExcludedAssetSelectionComponent
                    ref="assetSelectionRef"
                    v-model="modelValue.execludeAssetIds"
                    :disabled="disabled"
                    :asset-type-id="modelValue.assetTypeId"
                    :qualifications="modelValue.qualifications"
                    scrollable
                    :validate-form="validateForm"
                  />
                </div>
              </FlotoFormItem>
            </MCol>
          </MRow>
        </MCol>
      </template>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { calculateTableHeight } from '@/utils/table'
import { getSupportedQualApi } from '../../api/manage-baseline-api'
import QualificationList from '@/components/qualification/qualification-list.vue'
import ExcludedAssetSelectionComponent from './excluded-asset-selection-component.vue'

defineOptions({ name: 'BaselineAutoAssignment' })

const { tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
  disabled: { type: Boolean, default: false },
  validateForm: { type: Function, default: undefined },
})

const emit = defineEmits(['update:modelValue'])

const supportedQual = ref({})
const assetSelectionRef = ref(null)

const assetTableHeight = computed(() => {
  const length = (props.modelValue.execludeAssetIds || []).length
  return Math.max(calculateTableHeight(length), 250)
})

const qualificationOptions = computed(() => {
  return supportedQual.value.qualifications || []
})

watch(
  () => props.modelValue.qualifications,
  (newValue, preValue) => {
    if (newValue !== preValue) {
      emit('update:modelValue', {
        ...props.modelValue,
        execludeAssetIds: [],
      })
      assetSelectionRef.value?.refresh()
    }
  }
)

onMounted(() => {
  getSupportedQualApi().then((data) => {
    supportedQual.value = Object.freeze(data)
  })
})
</script>
