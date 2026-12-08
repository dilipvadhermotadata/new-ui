<template>
  <MRow :gutter="0" class="bg-neutral-lightest p-3 rounded">
    <MCol :size="12">
      <MRow class="flex flex-1 items-center flex-no-wrap">
        <MCol :size="2">
          <MonthPicker id="month-picker" v-model="formData.month" />
        </MCol>
        <MCol :size="2">
          <DayPicker id="day-picker" v-model="formData.day" :month="formData.month" />
        </MCol>
        <MCol v-if="!formData.isRecurringHoliday" :size="2">
          <YearPicker
            v-if="!formData.isRecurringHoliday"
            id="year-picker"
            v-model="formData.year"
          />
        </MCol>

        <MCol class="flex-grow">
          <div class="flex items-center">
            <MCheckbox
              id="is-recurring"
              :checked="formData.isRecurringHoliday"
              @change="handleRecurringChange"
            />
            <span class="ml-2 mr-4" style="white-space: nowrap">{{ t('recurring_holiday') }}</span>
            <MInput
              id="name-input"
              v-model="formData.name"
              class="mx-4"
              :placeholder="t('holidays_name')"
            />
            <MButton
              id="add-holidays-btn"
              variant="primary"
              outline
              :disabled="
                !(formData.name || '').trim() ||
                (formData.name || '').length > 100 ||
                (!formData.isRecurringHoliday && !formData.year)
              "
              @click="addHoliday"
            >
              {{ editingHolidayId ? t('update') : t('add') }}
              {{ __tc('holidays') }}
            </MButton>
          </div>
        </MCol>
      </MRow>
    </MCol>
    <MCol :size="12">
      <TransitionGroup name="slideLeft">
        <MRow
          v-for="(holiday, index) in modelValue"
          :key="holiday.guid"
          :gutter="0"
          class="flex-no-wrap border-neutral-lighter border-b border-solid border-t-0 border-l-0 border-r-0 p-2"
          :class="{ 'border-t mt-2': index === 0 }"
        >
          <MCol :size="1" class="text-ellipsis"> {{ index + 1 }}. </MCol>
          <MCol :size="3" class="text-ellipsis">
            {{ monthName(holiday.month) }} {{ holiday.day }}
            {{ holiday.year === 0 ? '' : holiday.year }}
            <span v-if="holiday.isRecurringHoliday" class="text-neutral-light">
              ({{ t('recurring_holiday') }})
            </span>
          </MCol>
          <MCol :size="6" class="px-4 text-ellipsis" :title="holiday.name">{{ holiday.name }}</MCol>
          <MCol :size="2" class="text-right">
            <MTooltip>
              <template v-slot:trigger>
                <MIcon
                  :id="`edit-${holiday.guid}`"
                  :name="editingHolidayId === holiday.guid ? 'times' : 'pencil'"
                  class="cursor-pointer mx-2 text-neutral-light"
                  size="lg"
                  @click="
                    editingHolidayId === holiday.guid ? resetFormData() : editHoliday(holiday)
                  "
                />
              </template>
              {{ editingHolidayId === holiday.guid ? t('cancel') : t('edit') }}
            </MTooltip>
            <MTooltip>
              <template v-slot:trigger>
                <FlotoDeleteBtn
                  :message="
                    t('confirm_remove_item', {
                      item: 'holiday',
                    })
                  "
                  @trigger="active = true"
                  @cancel="active = false"
                  @confirm="removeHoliday(holiday.guid)"
                >
                  <MIcon name="times-circle" size="lg"></MIcon>
                </FlotoDeleteBtn>
              </template>
              {{ t('remove') }}
            </MTooltip>
          </MCol>
        </MRow>
      </TransitionGroup>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import SortBy from 'lodash/sortBy'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'
import monthName from '@/filters/month-name'
import MonthPicker from '@/components/data-picker/month-picker.vue'
import DayPicker from '@/components/data-picker/day-picker.vue'
import YearPicker from '@/components/data-picker/year-picker.vue'

defineOptions({ name: 'YearlyHolidays' })

const props = defineProps({
  modelValue: { type: Array, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { t, __tc } = useI18n()

const formData = ref({
  month: 1,
  day: 1,
  name: '',
  year: Moment().year(),
  isRecurringHoliday: false,
})
const editingHolidayId = ref(null)
const active = ref(false)

function sortHolidays(holidays) {
  return SortBy(holidays, (x) => Moment(`${x.month}-${x.day}-${x.year}`, 'M-D-Y'))
}

function addHoliday() {
  if (editingHolidayId.value) {
    // Update existing holiday
    const updatedHolidays = props.modelValue.map((holiday) => {
      if (holiday.guid === editingHolidayId.value) {
        return {
          ...formData.value,
          guid: editingHolidayId.value,
        }
      }
      return holiday
    })
    emit('update:modelValue', sortHolidays(updatedHolidays))
    editingHolidayId.value = null
  } else {
    // Add new holiday
    emit(
      'update:modelValue',
      sortHolidays([
        ...(props.modelValue || []),
        {
          ...formData.value,
          guid: generateId(),
        },
      ])
    )
  }
  resetFormData()
}

function editHoliday(holiday) {
  editingHolidayId.value = holiday.guid
  formData.value = {
    month: holiday.month,
    day: holiday.day,
    name: holiday.name,
    year: holiday.year,
    isRecurringHoliday: holiday.isRecurringHoliday,
  }
}

function resetFormData() {
  editingHolidayId.value = null
  formData.value = {
    month: 1,
    day: 1,
    name: '',
    year: Moment().year(),
    isRecurringHoliday: false,
  }
}

function removeHoliday(guid) {
  emit(
    'update:modelValue',
    props.modelValue.filter((h) => h.guid !== guid)
  )
}

function handleRecurringChange(checked) {
  formData.value = {
    ...formData.value,
    isRecurringHoliday: checked,
    year: 0,
  }
}
</script>
