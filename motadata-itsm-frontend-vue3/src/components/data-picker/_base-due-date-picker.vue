<template>
  <div v-if="isShowAge">
    <MTooltip>
      <template #trigger>
        <ToolTipDeatils
          :is-couter-stopped="isCouterStopped"
          :pendding-in-status="penddingInStatus"
          :is-over-due="isOverDue"
          :diff="formatDuration(diff, undefined, isHumanize)"
          :prefix="prefix"
          is-show-age
          class="text-ellipsis"
        />
      </template>
      <div class="flex flex-wrap">
        <ToolTipDeatils
          :is-couter-stopped="isCouterStopped"
          :pendding-in-status="penddingInStatus"
          :is-over-due="isOverDue"
          :diff="formatDuration(diff, undefined, isHumanize)"
          is-show-age
          :prefix="prefix"
        >
          <slot name="after-text" :toggle="toggleDatepicker" />
        </ToolTipDeatils>
      </div>
    </MTooltip>
  </div>
  <div v-else-if="compactView">
    <MTooltip>
      <template #trigger>
        <div class="flex items-center">
          <MIcon
            :name="isOverDue ? 'hourglass-full' : 'hourglass'"
            :size="iconSize"
            :style="{ color: dueColorVar }"
          />
          <span :style="{ color: dueColorVar }" class="pl-2">{{
            formatDuration(diff, undefined, isHumanize)
          }}</span>
        </div>
      </template>
      <div class="flex flex-wrap">
        <ToolTipDeatils
          :is-couter-stopped="isCouterStopped"
          :pendding-in-status="penddingInStatus"
          :is-over-due="isOverDue"
          :diff="formatDuration(diff, undefined, isHumanize)"
          :prefix="prefix"
        >
          <slot name="after-text" :toggle="toggleDatepicker" />
        </ToolTipDeatils>
      </div>
    </MTooltip>
  </div>
  <div
    v-else
    class="flex flex-1 items-center"
    :class="[
      asDropdown && type !== 'secondary' ? 'rounded p-0' : '',
      asDropdown ? 'dropdown-trigger' : '',
      type === 'secondary' ? 'secondary-trigger' : '',
      useMargin ? 'mr-4' : '',
    ]"
    :style="
      asDropdown && type !== 'secondary'
        ? {
            color: 'var(--dropdown-trigger-color)',
            backgroundColor: 'var(--dropdown-trigger-bg-color)',
          }
        : {}
    "
  >
    <div auto-size class="relative" :class="{ 'mx-1': !asDropdown }">
      <a
        :class="{ 'cursor-default': disabled, 'cursor-pointer': !disabled }"
        @click.stop="toggleDatepicker"
      >
        <div
          :class="[
            asDropdown && !isCouterStopped && !isOverDue ? 'bg-secondary-green' : '',
            asDropdown && isOverDue ? 'bg-secondary-red' : '',
            asDropdown && isCouterStopped ? 'bg-neutral-light' : '',
            asDropdown ? 'w-12 h-12 flex items-center justify-center' : '',
            asDropdown && type !== 'secondary' ? 'p-2' : '',
          ]"
          :style="asDropdown ? { borderRadius: '4px 0 0 4px' } : {}"
        >
          <MIcon
            name="clock"
            :size="iconSize"
            :class="{ 'text-white': asDropdown }"
            :style="!asDropdown ? { color: dueColorVar } : {}"
          />
        </div>
      </a>
      <FlotoDatePicker
        v-if="isDatepickerOpen"
        :model-value="modelValue"
        :show-time="false"
        :end-of-day="true"
        :get-popup-container="() => $el"
        class="absolute z-50 mt-2"
        @change="handleDateChange"
        @blur="hideDatepicker"
      />
    </div>
    <div
      class="details flex flex-1 flex-col text-ellipsis py-1 mx-1"
      :style="{ lineHeight: '14px' }"
    >
      <div
        class="flex flex-wrap items-center"
        :class="{ 'font-medium': asDropdown }"
        :style="asDropdown ? { color: dueColorVar } : {}"
      >
        <slot name="before-text" :toggle="toggleDatepicker" />

        <div class="flex flex-1 text-ellipsis">
          <MTooltip>
            <template #trigger>
              <ToolTipDeatils
                :is-couter-stopped="isCouterStopped"
                :pendding-in-status="penddingInStatus"
                :is-over-due="isOverDue"
                :diff="formatDuration(diff, undefined, isHumanize)"
                :prefix="prefix"
                class="text-ellipsis"
              />
            </template>
            <div class="flex flex-wrap">
              <ToolTipDeatils
                :is-couter-stopped="isCouterStopped"
                :pendding-in-status="penddingInStatus"
                :is-over-due="isOverDue"
                :diff="formatDuration(diff, undefined, isHumanize)"
                :prefix="prefix"
              >
                <slot name="after-text" :toggle="toggleDatepicker" />
              </ToolTipDeatils>
            </div>
          </MTooltip>
        </div>
        <MTooltip v-if="!disabled && showIcon">
          <template #trigger>
            <MIcon
              name="pencil"
              class="cursor-pointer ml-2 text-neutral"
              @click.stop="toggleDatepicker"
            />
          </template>
          {{ t('edit') }}
        </MTooltip>
      </div>
      <slot name="after-text" :toggle="toggleDatepicker" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, h } from 'vue'
import Moment from 'moment'
import duration from '@/filters/duration'
import { useI18n } from '@/composables/useI18n'
import { useStatusComputed } from '@/state/status'
import Bus from '@/utils/emitter'

const ToolTipDeatils = {
  props: {
    isCouterStopped: { type: Boolean, required: true },
    penddingInStatus: { type: String, default: undefined },
    isOverDue: { type: Boolean, required: true },
    prefix: { type: String, required: true },
    diff: { type: [Number, String], required: true },
    isShowAge: { type: Boolean, default: false },
  },
  name: 'ToolTipDeatils',
  setup(props, { slots }) {
    const { t, tc } = useI18n()

    return () =>
      h('span', [
        props.isCouterStopped
          ? h('span', [
              t('in'),
              " '",
              props.penddingInStatus,
              "' ",
              t('status'),
              ' ',
              t('since'),
              ' ',
            ])
          : props.isShowAge
            ? tc(props.prefix)
            : h('span', [
                !props.isOverDue ? `${t('prefix_due_in', { prefix: tc(props.prefix) })} ` : '',
                props.isOverDue ? `${t('prefix_overdue_by', { prefix: tc(props.prefix) })} ` : '',
              ]),
        h('span', [props.diff, slots.default && slots.default()]),
      ])
  },
}

defineOptions({
  name: 'FlotoDueDatePicker',
})

const props = defineProps({
  type: { type: String, default: undefined },
  modelValue: { type: Number, required: true },
  statusId: { type: Number, default: undefined },
  moduleName: { type: String, required: true },
  iconSize: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  showIcon: { type: Boolean, default: true },
  isHumanize: { type: Boolean, default: false },
  asDropdown: { type: Boolean, default: false },
  prefix: { type: String, default: '' },
  useMargin: { type: Boolean, default: true },
  compactView: { type: Boolean, default: false },
  calculatedDiff: { type: [Number], default: undefined },
  isShowAge: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'selected'])

const { t, tc } = useI18n()
const statusComputed = useStatusComputed()

const diff = ref(0)
const isDatepickerOpen = ref(false)
let currentInterval = null

const isOverDue = computed(() => {
  if (props.modelValue > 0 && diff.value < 0) {
    return true
  }
  return false
})

const isCouterStopped = computed(() => {
  if (props.modelValue < 0) {
    return true
  }
  return false
})

// Resolve color from CSS variables so styles come from variable.less/style.css
const dueColorVar = computed(() => {
  if (isCouterStopped.value) return 'var(--secondary-orange)'
  if (isOverDue.value) return 'var(--secondary-red)'
  return 'var(--secondary-green)'
})

const penddingInStatus = computed(() => {
  return (
    (statusComputed[`${props.moduleName}Status`]?.value || []).find(
      (s) => s.key === props.statusId
    ) || {}
  ).text
})

function formatDuration(value, defaultValue, isHumanize) {
  return duration(value, defaultValue, isHumanize)
}

function handleDateChange($event) {
  emit('update:modelValue', $event)
  emit('selected', $event)
  hideDatepicker()
}

function hideDatepicker() {
  isDatepickerOpen.value = false
}

function toggleDatepicker(event) {
  if (props.disabled) {
    return
  }
  event?.stopPropagation()
  isDatepickerOpen.value = !isDatepickerOpen.value
}

function getDiff() {
  if (props.modelValue === 0) {
    return 0
  }
  if (props.calculatedDiff) {
    return props.calculatedDiff
  }
  const actual = Moment.unix(Math.abs(props.modelValue) / 1000)
  const today = Moment()
  const diffValue = actual.diff(today, 'millisecond')
  return diffValue
}

watch(
  () => props.modelValue,
  () => {
    diff.value = getDiff()
  },
  { immediate: true }
)

onMounted(() => {
  Bus.on('refresh-age', () => {
    diff.value = getDiff()
  })

  if (props.asDropdown) {
    currentInterval = setInterval(() => {
      diff.value = getDiff()
    }, 60000)
  }
})

onBeforeUnmount(() => {
  Bus.off('refresh-age')

  if (currentInterval) {
    clearInterval(currentInterval)
    currentInterval = null
  }
})
</script>
