<template>
  <!-- Card headers show the status as a tinted pill, as the reference does;
       a bare dot + label there inherits the card title's large bold type. -->
  <MTooltip v-if="pill && known" :title="option.text">
    <template #trigger>
      <DetailTagPill class="max-w-full" :color="option.color">
        <span class="flex items-center gap-1.5 min-w-0">
          <span
            class="execution-dot w-1.5 h-1.5 rounded-full flex-none"
            :class="
              option.busy
                ? 'bg-transparent border border-solid border-current border-t-transparent animate-spin motion-reduce:animate-none'
                : 'bg-current'
            "
          />
          <span class="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">{{
            option.text
          }}</span>
        </span>
      </DetailTagPill>
    </template>
  </MTooltip>
  <!-- flex (not inline-flex) + max-w-full keep the cell inside its column, so a long label can shrink
       and end in an ellipsis instead of being clipped mid-word. -->
  <MTooltip v-else :title="option.text">
    <template #trigger>
      <span class="flex items-center gap-2 min-w-0 max-w-full">
        <!-- A spinning ring means work is happening on that endpoint right now. -->
        <span
          class="execution-dot w-2.5 h-2.5 rounded-full flex-none"
          :class="
            option.busy
              ? 'bg-transparent border-2 border-solid border-current border-t-transparent animate-spin motion-reduce:animate-none'
              : 'bg-current'
          "
          :style="{ color: option.color }"
        />
        <span class="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">{{
          option.text
        }}</span>
      </span>
    </template>
  </MTooltip>
</template>

<script setup>
import { computed } from 'vue'
import { executionStatusByKey } from '@/data/execution-status'
import DetailTagPill from '@/components/detail-card/detail-tag-pill.vue'

defineOptions({ name: 'ExecutionStatusCell' })

const props = defineProps({
  status: { type: String, default: undefined },
  /** Tinted chip instead of the table cell's dot + label. */
  pill: { type: Boolean, default: false },
})

const statusMap = executionStatusByKey()

const known = computed(() => Boolean(statusMap[props.status]))
const option = computed(() => statusMap[props.status] || { text: '---', color: 'transparent' })
</script>
