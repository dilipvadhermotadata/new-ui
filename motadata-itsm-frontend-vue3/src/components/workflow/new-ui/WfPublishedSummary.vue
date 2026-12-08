<template>
  <!-- Read-only summary panel shown in place of the config drawer once a
       workflow is published. Presentational; data comes from the parent. -->
  <div class="wf-summary flex flex-col gap-3 rounded-lg border wf-border bg-page p-4">
    <div class="flex items-center justify-between">
      <span
        class="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium"
        :style="typeChipStyle"
      >
        <MIcon name="bullseye" type="fal" size="sm" />
        {{ typeLabel }}
      </span>

      <MDropdown placement="bottomRight" trigger="click">
        <template #trigger>
          <MButton
            type="button"
            variant="transparent"
            :shadow="false"
            class="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium"
            :style="statusChipStyle"
          >
            <span class="w-1.5 h-1.5 rounded-[50%]" :style="{ backgroundColor: statusColor }" />
            {{ statusLabel }}
            <MIcon name="chevron-down" size="xs" />
          </MButton>
        </template>
        <template #menu>
          <MMenu>
            <MMenuItem v-for="opt in statusOptions" :key="opt" @click="$emit('status-change', opt)">
              {{ t(opt) }}
            </MMenuItem>
          </MMenu>
        </template>
      </MDropdown>
    </div>

    <p class="m-0 text-sm font-semibold wf-text-primary">{{ name }}</p>

    <div>
      <p class="m-0 text-xs font-medium page-secondary-text-color">{{ t('summary') }}</p>
      <p class="mt-1 m-0 text-(length:--wf-text-13) leading-snug wf-text-primary">{{ summary }}</p>
    </div>

    <p class="m-0 text-xs page-secondary-text-color">
      {{ t('module') }} : <span class="font-medium wf-text-primary">{{ moduleName }}</span>
    </p>

    <p v-if="publishedOn" class="m-0 text-xs page-secondary-text-color">
      {{ t('published_on') }} : <span class="font-medium wf-text-primary">{{ publishedOn }}</span>
    </p>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { colors, getColorFadeValue } from '@utils/color'

defineOptions({ name: 'WfPublishedSummary' })

const { t, __t } = useI18n()

const props = defineProps({
  name: { type: String, default: '' },
  // 'event' | 'periodic'
  workflowType: { type: String, default: 'event' },
  // 'active' | 'inactive' | 'draft'
  status: { type: String, default: 'active' },
  summary: { type: String, default: '' },
  moduleName: { type: String, default: '' },
  publishedOn: { type: String, default: '' },
})

defineEmits(['status-change'])

const statusOptions = ['active', 'inactive']

const typeLabel = computed(() =>
  props.workflowType === 'periodic' ? t('periodic') : __t('event_based')
)

const statusLabel = computed(() => t(props.status))

const statusColor = computed(() => {
  if (props.status === 'active') return colors.success
  if (props.status === 'draft') return colors.warning
  return colors['neutral-light']
})

function tint(color, alpha) {
  const faded = getColorFadeValue(color, alpha)
  return faded ? faded.toRgbString() : 'transparent'
}

const typeChipStyle = computed(() => ({
  color: colors.purple,
  backgroundColor: tint(colors.purple, 0.12),
}))

const statusChipStyle = computed(() => ({
  color: statusColor.value,
  backgroundColor: tint(statusColor.value, 0.12),
}))
</script>
