<template>
  <div class="flex flex-col counter-steps pt-4">
    <!-- Clip-path chevrons overlapping 7px so each tip nests in the next notch;
         MSteps/MTag can't draw this shape. -->
    <div class="flex items-start chg-stepper">
      <div
        v-for="(stage, index) in segments"
        :key="stage.key"
        class="chg-stepper-item shrink-0"
        :class="{ '-ml-[7px]': index > 0 }"
      >
        <div
          class="flex h-[30px] items-center justify-center gap-1.5 overflow-hidden whitespace-nowrap text-[length:var(--text-sm)] font-semibold"
          :class="[
            index === 0 ? 'pl-3' : 'pl-[21px]',
            index === segments.length - 1 ? 'pr-3' : 'pr-[21px]',
          ]"
          :style="segmentStyle(index)"
        >
          <MIcon :name="stage.status === 'success' ? 'check' : stage.icon" size="md" />
          <span>{{ stage.text }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

defineOptions({ name: 'DetailStageStepper' })

const props = defineProps({
  /** Ordered workflow: [{ key, text, icon }]. */
  stages: { type: Array, required: true },
  /** Stage the record is in; earlier ones read done, later ones pending. */
  currentKey: { type: String, default: undefined },
  /** Reaching this stage marks the whole workflow done. */
  finalKey: { type: String, default: undefined },
})

const SEGMENT_COLORS = {
  success: { background: 'var(--tag-green-bg)', color: 'var(--secondary-green)' },
  progress: {
    background: 'var(--primary)',
    color: 'var(--primary-contrast-text, var(--primary-button-text))',
  },
  pending: { background: 'var(--neutral-lightest)', color: 'var(--neutral-regular)' },
}

const segments = computed(() => {
  // An unknown stage reads as the workflow's start.
  const index = Math.max(
    props.stages.findIndex((s) => s.key === props.currentKey),
    0
  )
  const allDone = !!props.finalKey && props.currentKey === props.finalKey
  return props.stages.map((stage, i) => {
    let status = 'pending'
    if (allDone || i < index) status = 'success'
    // The running stage stays in the accent fill even while rejected; the
    // rejection surfaces elsewhere (status label, sidebar), not as a recolour.
    else if (i === index) status = 'progress'
    return { ...stage, status }
  })
})

function segmentStyle(index) {
  const isFirst = index === 0
  const isLast = index === segments.value.length - 1
  const clipPath = isFirst
    ? 'polygon(0 0, calc(100% - 11px) 0, 100% 50%, calc(100% - 11px) 100%, 0 100%)'
    : isLast
      ? 'polygon(0 0, 100% 0, 100% 100%, 0 100%, 11px 50%)'
      : 'polygon(0 0, calc(100% - 11px) 0, 100% 50%, calc(100% - 11px) 100%, 0 100%, 11px 50%)'
  return { ...SEGMENT_COLORS[segments.value[index].status], clipPath }
}
</script>
