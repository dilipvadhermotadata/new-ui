<template>
  <!-- Colourful info card shown on hover of a node in the picker. Dark slate
       card with a directional tail. Sections render only when their data exists.
       Colours are applied inline (the card is teleported out of the app's style
       scope, so utility colour classes are unreliable here). -->
  <div class="wf-node-info-popover relative w-80">
    <div
      class="wf-node-info-popover__card rounded-lg px-4 py-3.5 max-h-100 overflow-y-auto shadow-[0_8px_24px_rgba(0,0,0,0.25)]"
      :style="{ backgroundColor: C.bg }"
    >
      <!-- Node name (header — the only larger text), then the description. -->
      <p
        v-if="title"
        class="m-0 mb-1.5 text-(length:--wf-text-13) font-medium leading-relaxed"
        :style="{ color: C.name }"
      >
        {{ title }}
      </p>
      <p class="m-0 text-sm font-semibold leading-relaxed" :style="{ color: C.title }">
        {{ description }}
      </p>

      <!-- How to use -->
      <section v-if="howToUse" class="mt-3 pl-3 border-l" :style="{ borderColor: C.divider }">
        <p class="m-0 text-sm font-medium" :style="{ color: C.heading }">{{ __t('how_to_use') }}</p>
        <p class="mt-1.5 m-0 text-sm leading-relaxed" :style="{ color: C.body }">{{ howToUse }}</p>
      </section>

      <!-- Output -->
      <section
        v-if="outputLines.length"
        class="mt-3 pl-3 border-l"
        :style="{ borderColor: C.divider }"
      >
        <p class="m-0 text-sm font-medium" :style="{ color: C.heading }">{{ t('output') }}</p>
        <ul class="mt-1.5 m-0 p-0 list-none">
          <li
            v-for="(line, i) in outputLines"
            :key="i"
            class="flex items-start gap-2 mt-1 text-sm leading-relaxed"
            :style="{ color: C.body }"
          >
            <span
              v-if="line.bullet"
              class="mt-1.5 w-1.5 h-1.5 rounded-[50%] shrink-0"
              :style="{ backgroundColor: toneColor(line.tone) }"
            />
            <span>{{ line.text }}</span>
          </li>
        </ul>
      </section>

      <!-- Example -->
      <section v-if="example" class="mt-3 pl-3 border-l" :style="{ borderColor: C.divider }">
        <p class="m-0 text-sm font-medium" :style="{ color: C.heading }">{{ t('example') }}</p>
        <p class="mt-1.5 m-0 text-sm italic leading-relaxed" :style="{ color: C.body }">
          {{ example }}
        </p>
      </section>

      <!-- Limitation -->
      <section v-if="limitation" class="mt-3 pl-3 border-l" :style="{ borderColor: C.divider }">
        <p class="m-0 text-sm font-medium" :style="{ color: C.heading }">{{ __t('limitation') }}</p>
        <p class="mt-1.5 m-0 text-sm leading-relaxed" :style="{ color: C.body }">
          {{ limitation }}
        </p>
      </section>

      <!-- Optional records cap badge -->
      <span
        v-if="badge"
        class="inline-block mt-3 px-3 py-1 text-sm rounded border"
        :style="{ color: C.badge, borderColor: C.badge }"
      >
        {{ badge }}
      </span>
    </div>

    <!-- Directional tail -->
    <span
      v-if="tail !== 'none'"
      class="absolute top-6 w-2.5 h-2.5 rotate-45"
      :class="tail === 'right' ? '-right-1' : '-left-1'"
      :style="{ backgroundColor: C.bg }"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { parseOutput } from './data/node-info'
import { colors } from '@utils/color'

defineOptions({ name: 'WfNodeInfoPopover' })

const { t, __t } = useI18n()

// Fixed dark-card palette — centralised as design tokens in variable.less
// (--wf-node-info-*), matched to Figma (Nodebase-Workflow, node 1146-82767). The card
// is intentionally theme-independent, so these tokens are defined once (not overridden
// in the dark theme). Green/red bullet tones still come from the shared palette.
const C = {
  bg: 'var(--wf-node-info-bg)',
  name: 'var(--wf-node-info-name)',
  title: 'var(--wf-node-info-title)',
  heading: 'var(--wf-node-info-heading)',
  body: 'var(--wf-node-info-body)',
  divider: 'var(--wf-node-info-divider)',
  badge: 'var(--wf-node-info-badge)',
}

const props = defineProps({
  // Node name (muted heading above the description).
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  howToUse: { type: String, default: '' },
  // Raw Output cell text — parsed into coloured bullet lines.
  output: { type: String, default: '' },
  example: { type: String, default: '' },
  limitation: { type: String, default: '' },
  // Optional pill, e.g. "200 Records".
  badge: { type: String, default: '' },
  // Tail direction toward the trigger row.
  tail: {
    type: String,
    default: 'right',
    validator: (v) => ['left', 'right', 'none'].includes(v),
  },
})

const outputLines = computed(() => parseOutput(props.output))

function toneColor(tone) {
  if (tone === 'positive') return colors.success
  if (tone === 'negative') return colors.error
  // Neutral bullets = Figma Primary blue #3d8bd0 (node 1146-82767).
  return colors.primary
}
</script>
