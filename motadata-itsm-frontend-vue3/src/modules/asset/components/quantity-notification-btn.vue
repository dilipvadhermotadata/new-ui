<template>
  <MPopover
    :key="rendorCount"
    placement="bottomRight"
    :overlay-style="{ width: '300px' }"
    overlay-class-name="form-overlay"
    trigger="click"
    @openChange="handleShow"
  >
    <template #trigger>
      <MButton variant="neutral-lighter" class="text-light" :shadow="false" shape="circle">
        <MTooltip placement="left">
          <template #trigger>
            <MIcon class="text-light" name="bell" size="md" />
          </template>
          {{ tc('notification_setting', 2) }}
        </MTooltip>
      </MButton>
    </template>
    <template #content>
      <h6>{{ tc('notification_setting', 2) }}</h6>
      <FlotoForm @submit="handleFormSubmit" :key="rendorCount">
        <FlotoFormItem :label="tc('enabled')">
          <MSwitch
            :checked="formData.enableMinQuantityNotification"
            @change="formData.enableMinQuantityNotification = $event"
            size="small"
            class="mr-2"
          />
        </FlotoFormItem>
        <FlotoFormItem
          v-model="formData.minQuantity"
          :label="`${t('minimum_quantity')}`"
          :rules="minimumQuantityValidations"
        >
          <MInputGroup compact class="input-group-container">
            <div class="flex-1">
              <MInputNumber
                id="quanitity-input"
                v-model="formData.minQuantity"
                :precision="0"
                :placeholder="`${t('minimum_quantity')}`"
              />
            </div>
            <MSelect
              :value="formData.minQuantityType"
              :placeholder="t('select')"
              :options="minQualntityTypeOptinsData"
              as-input
              :dropdown-match-select-width="false"
              :allow-clear="false"
              class="duration-type"
              input-classes="rounded-tl-none rounded-bl-none"
              @update:value="formData.minQuantityType = $event"
            >
            </MSelect>
          </MInputGroup>
        </FlotoFormItem>
        <template #submit>
          <div class="text-right">
            <MButton type="submit" :loading="porcessing">
              {{ t('update') }}
            </MButton>
          </div>
        </template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { minQualntityTypeOptins } from '../helpers/option-map'

const props = defineProps({
  asset: { type: Object, required: true },
  updateApi: { type: Function, required: true },
})

const minQualntityTypeOptinsData = minQualntityTypeOptins()
const minQuantityTypeOptions = computed(() =>
  (minQualntityTypeOptinsData || []).map((o) => ({ label: o.text, value: o.key }))
)

const formData = reactive({
  enableMinQuantityNotification: false,
  minQuantityType: 'unit',
  minQuantity: 0,
})
const porcessing = ref(false)
const rendorCount = ref(1)

const { t, tc } = useI18n()

const minimumQuantityValidations = computed(() => {
  const base =
    formData.minQuantityType === 'percentage'
      ? { min_value: 0, max_value: 100 }
      : { min_value: 0, max_value: true }
  // A 0 threshold is only meaningless while notifications are on; disabled settings must stay saveable at the default 0.
  return formData.enableMinQuantityNotification
    ? { required: true, nonzero: true, ...base }
    : { required: true, ...base }
})

const handleFormSubmit = () => {
  porcessing.value = true
  props
    .updateApi(formData)
    .then(() => {
      porcessing.value = false
      rendorCount.value = rendorCount.value + 1
    })
    .finally(() => {
      porcessing.value = false
    })
}

const handleShow = (isOpen) => {
  if (!isOpen) return
  Object.assign(formData, {
    enableMinQuantityNotification: !!props.asset.enableMinQuantityNotification,
    minQuantityType: props.asset.minQuantityType || 'unit',
    minQuantity: typeof props.asset.minQuantity === 'number' ? props.asset.minQuantity : 0,
  })
}
</script>
