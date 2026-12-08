<template>
  <MRow :gutter="0" class="bg-neutral-lightest p-3 rounded">
    <MCol :size="12">
      <MRow class="flex items-center flex-no-wrap">
        <MCol :size="3">
          <FlotoDropdownPicker
            id="day-number-picker"
            v-model="formData.dayNumber"
            searchable
            as-input
            :options="dayNumberOptions"
          />
        </MCol>
        <MCol :size="3">
          <DayPicker id="day-picker" v-model="formData.day" />
        </MCol>
        <MCol>
          <MInput id="name-input" v-model="formData.name" :placeholder="t('excluded_time_name')" />
        </MCol>
        <MCol auto-size>
          <MButton
            id="add-time-btn"
            variant="primary"
            outline
            :disabled="
              !((formData.name || '').trim() && formData.dayNumber && formData.day) ||
              (formData.name || '').length > 250
            "
            @click="addExcludedTime"
          >
            {{ t('add_time') }}
          </MButton>
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="12">
      <TransitionGroup name="slideLeft">
        <MRow
          v-for="(item, index) in modelValue"
          :key="item.guid"
          :gutter="0"
          class="flex-no-wrap border-neutral-lighter border-b border-solid border-t-0 border-l-0 border-r-0 p-2"
          :class="{ 'border-t mt-2': index === 0 }"
        >
          <MCol :size="3" class="text-ellipsis">
            {{ (dayNumberOptions.find((d) => d.key === item.dayNumber) || {}).text }}
            {{ item.day }}
          </MCol>
          <MCol :size="7" class="px-4 text-ellipsis" :title="item.name">{{ item.name }}</MCol>
          <MCol :size="2" class="text-secondary-red text-right">
            <MIcon
              name="times-circle"
              size="lg"
              class="cursor-pointer"
              @click="removeItem(item.guid)"
            />
          </MCol>
        </MRow>
      </TransitionGroup>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import DayPicker from './day-picker.vue'

defineOptions({ name: 'ExcludedTimes' })

const props = defineProps({
  modelValue: { type: Array, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const dayNumberOptions = [
  { text: tc('first'), key: 'first' },
  { text: tc('second'), key: 'second' },
  { text: tc('third'), key: 'third' },
  { text: tc('fourth'), key: 'fourth' },
  { text: tc('last'), key: 'last' },
]

const defaultFormData = () => ({
  dayNumber: 'first',
  day: Moment(1, 'E').locale('en').format('dddd'),
  name: '',
})

const formData = ref(defaultFormData())

function sortExcludedTimes(excludedTimes) {
  return excludedTimes
}

function addExcludedTime() {
  emit(
    'update:modelValue',
    sortExcludedTimes([
      ...(props.modelValue || []),
      {
        ...formData.value,
        guid: generateId(),
      },
    ])
  )
  formData.value = defaultFormData()
}

function removeItem(guid) {
  emit(
    'update:modelValue',
    props.modelValue.filter((h) => h.guid !== guid)
  )
}
</script>
