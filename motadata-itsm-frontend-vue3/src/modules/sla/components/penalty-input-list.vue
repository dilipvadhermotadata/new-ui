<template>
  <div>
    <MRow v-if="value.length" :gutter="0" class="rounded bordered border-neutral-lighter p-4 pt-3">
      <MCol>
        <MRow :gutter="0">
          <MCol>
            <FlotoFormItem :label="t('slaModule.penalty_type')">
              <MRadioGroup
                :model-value="slaPenaltyType"
                as-button
                :options="[
                  { text: t('slaModule.fixed'), value: 'fixed' },
                  { text: t('slaModule.cumulative'), value: 'cumulative' },
                ]"
                @update:model-value="setSlaPenaltyType"
              />
            </FlotoFormItem>
            <template v-if="slaPenaltyType === 'cumulative'">
              <FlotoFormItem
                id="apply_penalty_once_for_every_sla_breach"
                class="switch-form-item"
                :label="tc('slaModule.apply_penalty_once_for_every_sla_breach')"
              >
                <MSwitch
                  :checked="applyFullPenaltyOnEachUnit"
                  class="mr-2"
                  size="small"
                  @change="setApplyFullPenaltyOnEachUnit"
                />
              </FlotoFormItem>
              <BreachPenaltyInput
                :value="value"
                :apply-full-penalty-on-each-unit="applyFullPenaltyOnEachUnit"
                :type="type"
                @applyBreachPenalty-change="applyBreachPenalty = $event"
                @breach-penalty-toggle="emit('change', $event)"
              />
            </template>
          </MCol>
        </MRow>
        <template v-for="(penalty, index) in value" :key="penalty.guid">
          <PenaltyInput
            :value="penalty"
            :values="value"
            :module-name="moduleName"
            :order="index + 1"
            :apply-breach-penalty="applyBreachPenalty"
            @change="($event, unit) => changePenalty($event, penalty.guid, unit)"
            @remove="removeResponsePenalty(penalty.guid)"
          />
        </template>
      </MCol>
    </MRow>
    <MRow v-if="value.length"
      ><MCol :size="12" :gutter="0"><MDivider /></MCol
    ></MRow>
    <MRow :gutter="0">
      <MCol :size="12">
        <MButton
          v-if="slaPenaltyType === 'fixed' ? value.length < 1 : value.length < maxPenalty"
          outline
          @click="addPenalty"
        >
          {{ t('add_penalty') }}
        </MButton>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import FindIndex from 'lodash/findIndex'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import PenaltyInput from './penalty-input.vue'
import BreachPenaltyInput from './breach-penalty-input.vue'

defineOptions({ name: 'PenaltyInputList' })

const { t, tc } = useI18n()

const props = defineProps({
  max: { type: Number, required: true },
  value: { type: Array, required: true },
  moduleName: { type: String, required: true },
  type: { type: String, default: '' },
})

const emit = defineEmits(['change'])

const applyBreachPenalty = ref(false)

const slaPenaltyType = computed(() => {
  const lastIndex = (props.value || []).length - 1
  if (lastIndex >= 0) {
    return ((props.value || [])[lastIndex] || {}).penaltyType
  }
  return 'fixed'
})

function setSlaPenaltyType(penaltyType) {
  emit(
    'change',
    (props.value || []).map((v) => ({ ...(v || {}), penaltyType }))
  )
}

const applyFullPenaltyOnEachUnit = computed(() => {
  return ((props.value || [])[0] || {}).applyFullPenaltyOnEachUnit || false
})

function setApplyFullPenaltyOnEachUnit(value) {
  emit(
    'change',
    (props.value || []).map((v) => ({ ...(v || {}), applyFullPenaltyOnEachUnit: value }))
  )
}

const maxPenalty = computed(() => {
  if (slaPenaltyType.value !== 'fixed') {
    if ((props.value || []).find((v) => v.penaltyType === 'fixed')) {
      return props.max + 1
    }
    return props.max
  } else {
    return 1
  }
})

watch(slaPenaltyType, (newValue, prevValue) => {
  if (newValue !== prevValue) {
    emit('change', [...props.value.slice(0, 1)])
  }
})

function changePenalty(change, guid) {
  const unit = change.fromUnit
  const currencyId = change.currencyId
  const index = FindIndex(props.value, { guid })
  let updatedValue = [
    ...props.value.slice(0, index),
    { ...props.value[index], ...change },
    ...props.value.slice(index + 1),
  ]
  if (unit || currencyId) {
    updatedValue = updatedValue.map((v) => ({
      ...v,
      fromUnit: unit || v.fromUnit,
      toUnit: unit || v.toUnit,
      currencyId: currencyId || v.currencyId,
    }))
  }
  setTimeout(() => {
    emit('change', updatedValue)
  })
}

function removeResponsePenalty(guid) {
  emit(
    'change',
    props.value.filter((e) => e.guid !== guid)
  )
}

function addPenalty() {
  let newItem = {
    guid: generateId(),
    penaltyType: slaPenaltyType.value,
    applyFullPenaltyOnEachUnit: applyFullPenaltyOnEachUnit.value,
    fromUnit: 'hours',
    toUnit: 'hours',
    penaltyPerUnit: 'hours',
  }
  if ((props.value || []).length) {
    newItem = {
      ...newItem,
      fromUnit: (props.value || [])[0].fromUnit,
      toUnit: (props.value || [])[0].fromUnit,
      currencyId: (props.value || [])[0].currencyId,
    }
  }
  emit('change', [...props.value, newItem])
}
</script>
