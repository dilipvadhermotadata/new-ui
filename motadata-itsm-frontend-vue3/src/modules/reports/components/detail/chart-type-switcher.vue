<template>
  <MDropdown trigger="click" placement="bottomRight">
    <template #trigger>
      <MTooltip>
        <template #trigger>
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            :aria-label="t('chart')"
          >
            <MIcon :name="activeOption.icon" size="md" />
          </MButton>
        </template>
        {{ t('chart') }}
      </MTooltip>
    </template>
    <template #menu>
      <MMenu class="p-1-5" :selectable="false">
        <MMenuItem
          v-for="opt in options"
          :key="opt.key"
          @click="emit('update:modelValue', opt.key)"
        >
          <div class="flex items-center">
            <MIcon :name="opt.icon" size="md" class="mr-2" />
            <span class="flex-1">{{ opt.text }}</span>
            <MIcon v-if="opt.key === modelValue" name="check" size="md" class="text-primary ml-2" />
          </div>
        </MMenuItem>
      </MMenu>
    </template>
  </MDropdown>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { WidgetTypeConstants } from '@/components/chart/helper'

defineOptions({ name: 'ReportChartTypeSwitcher' })

const props = defineProps({
  /** WidgetTypeConstants value; view-only, never saved to the report. */
  modelValue: { type: String, default: WidgetTypeConstants.LINE },
  /** Types this report cannot draw (see chart-details.vue's visulizationTypeOptions). */
  excludeTypes: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

// Global keys, so no module prefix is involved; labels and Lucide glyphs match
// the reference's chart-type menu.
const ALL_OPTIONS = [
  { key: WidgetTypeConstants.LINE, text: 'line', icon: 'chart-line' },
  { key: WidgetTypeConstants.HORIZONTAL_BAR, text: 'bar', icon: 'chart-bar' },
  {
    key: WidgetTypeConstants.VERTICAL_BAR,
    text: 'column',
    icon: 'chart-column',
  },
  { key: WidgetTypeConstants.PIE, text: 'pie', icon: 'chart-pie' },
]

const options = computed(() =>
  ALL_OPTIONS.filter((o) => !props.excludeTypes.includes(o.key)).map((o) => ({
    ...o,
    text: t(o.text),
  }))
)

// A configured type the switcher doesn't offer still needs a trigger icon.
const activeOption = computed(
  () => options.value.find((o) => o.key === props.modelValue) || options.value[0]
)
</script>
