<template>
  <MDropdown v-model:open="open" placement="bottomRight">
    <template #trigger>
      <!-- native title, not MTooltip: an MTooltip wrapping this dropdown's trigger
           mispositions its overlay and fights the panel for the same pointer -->
      <slot name="trigger" :label="label" :resolved-range="resolvedRange">
        <MButton variant="outline" :shadow="false" :title="resolvedRange">
          <MIcon name="clock" size="md" />
          <span class="db-pill__label">{{ label }}</span>
          <MIcon name="chevron-down" size="md" class="text-muted" />
        </MButton>
      </slot>
    </template>
    <template #menu>
      <div class="rounded-md bg-[var(--dropdown-background)] shadow-popover">
        <slot name="header" />
        <div class="flex">
          <!-- ant-form-vertical: no MForm wraps these items, and without that class ant keeps
             the 32px horizontal-layout label row above each field.
             335px: the in-panel calendar is clamped to its field's width (its containing
             block), so the field is sized to the calendar's own 302px. -->
          <div class="ant-form-vertical flex flex-col p-4 border-r border-[var(--field-border-color)]">
            <div class="mb-3.5 text-base font-semibold text-regular">
              {{ t('absolute_time_range') }}
            </div>
            <!-- append-to-body="false" keeps the calendar inside this panel: appended to
               body, picking a date counts as an outside click and closes the dropdown.
               get-popup-container is inert — vue-datepicker-next has no such prop. -->
            <FlotoFormItem
              id="db-time-from"
              v-model="from"
              :label="t('from')"
              :rules="{ required: true, max_date: to }"
            >
              <FlotoDatePicker
                v-model="from"
                :allow-clear="false"
                :max-date="to"
                :append-to-body="false"
              />
            </FlotoFormItem>
            <FlotoFormItem
              id="db-time-to"
              v-model="to"
              :label="t('to')"
              :rules="{ required: true, min_date: from }"
            >
              <FlotoDatePicker
                v-model="to"
                :allow-clear="false"
                :min-date="from"
                :append-to-body="false"
              />
            </FlotoFormItem>
            <MButton
              id="apply-time-range-btn"
              class="self-start"
              :disabled="!isRangeValid"
              @click="applyAbsolute"
            >
              <MIcon name="check" size="xs" class="mr-1" />
              {{ t('apply_time_range') }}
            </MButton>
          </div>
          <div class="flex flex-col w-[240px] pt-3 px-2 pb-2">
            <MInput v-model="searchTerm" class="mb-2" :placeholder="t('search_quick_ranges')">
              <template #prefix>
                <MIcon name="search" size="xs" />
              </template>
            </MInput>
            <!-- the panel is already the floating surface — ant's menu shadow draws a second card -->
            <MMenu
              v-if="visibleRanges.length"
              class="max-h-[300px] overflow-y-auto !bg-transparent !border-0 !shadow-none"
              :selectable="false"
            >
              <MMenuItem
                v-for="option in visibleRanges"
                :key="option.key"
                class="db-time__option !text-[length:var(--text-body)]"
                :class="{
                  '!text-primary font-semibold': option.key === modelValue.timeType,
                }"
                @click="applyPreset(option.key)"
              >
                {{ option.text }}
              </MMenuItem>
            </MMenu>
            <div v-else class="p-2.5 text-body text-helper">
              {{ t('no_result_found') }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </MDropdown>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import {
  getTimeRangeOptions,
  getDateRangeFromOption,
} from '@/modules/dashboard/helpers/data-filters'

defineOptions({ name: 'FlotoTimeRangePicker' })

const props = defineProps({
  // the board's data filter: { timeType, startDate, endDate }
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['change'])

const { t } = useI18n()

const open = ref(false)
const searchTerm = ref('')
const from = ref(undefined)
const to = ref(undefined)
// 'custom' is deliberately not offered as a choice — the absolute panel is how you build one.
const quickRanges = getTimeRangeOptions(t).filter((option) => option.key !== 'custom')

const visibleRanges = computed(() => {
  const term = searchTerm.value.trim().toLowerCase()
  return term ? quickRanges.filter((o) => o.text.toLowerCase().includes(term)) : quickRanges
})

const resolvedRange = computed(
  () => `${datetime(props.modelValue.startDate)} - ${datetime(props.modelValue.endDate)}`
)

// A preset names itself; an absolute range has no name, so it shows the dates it resolved to.
const label = computed(
  () => quickRanges.find((o) => o.key === props.modelValue.timeType)?.text || resolvedRange.value
)

const isRangeValid = computed(() => Boolean(from.value && to.value && from.value <= to.value))

// Seed the absolute inputs from the active window on every open, so a custom range comes
// back editable and a preset hands over its resolved dates as the starting point.
watch(open, (isOpen) => {
  if (!isOpen) return
  searchTerm.value = ''
  from.value = props.modelValue.startDate
  to.value = props.modelValue.endDate
})

const applyPreset = (timeType) => {
  open.value = false
  if (timeType === props.modelValue.timeType) return
  emit('change', { timeType, ...(getDateRangeFromOption(timeType) || {}) })
}

const applyAbsolute = () => {
  if (!isRangeValid.value) return
  open.value = false
  emit('change', {
    timeType: 'custom',
    startDate: from.value,
    endDate: to.value,
  })
}
</script>
