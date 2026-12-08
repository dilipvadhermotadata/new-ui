<template>
  <div
    v-if="flattened"
    class="floto-fixed-view floto-fixed-view--flat flex flex-1 flex-col min-h-0 min-w-0 overflow-hidden"
  >
    <slot />
  </div>
  <div v-else class="floto-fixed-view flex flex-1 min-w-0 h-full">
    <div class="floto-fixed-view__col flex flex-col min-w-0 flex-grow">
      <div
        class="floto-fixed-view__fill min-h-full flex-no-wrap overflow-x-hidden flex"
        :class="{ 'h-0': noHeight }"
      >
        <div
          class="floto-fixed-view__body flex flex-col overflow-x-hidden flex-grow"
          :class="{ 'overflow-y-hidden': hideVerticalOverflow }"
        >
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, inject, provide } from 'vue'
import { FIXED_VIEW_CONTEXT } from './fixed-view-context'

defineOptions({
  name: 'FlotoFixedView',
})
const props = defineProps({
  gutter: { type: Number, default: 46 },
  // eslint-disable-next-line
  noHeight: { type: Boolean, default: true },
  // eslint-disable-next-line
  hideVerticalOverflow: { type: Boolean, default: true },
  // Lets descendant fixed views collapse to one box; each nested level otherwise adds four
  // flex levels, and Safari's layout cost doubles per level (Bug 47505).
  flattenNested: { type: Boolean, default: false },
})

const parent = inject(FIXED_VIEW_CONTEXT, null)

// Only a fill-and-clip view can collapse; content-sized ones keep their exact box model
const flattened = computed(
  () => Boolean(parent?.flattenNested) && props.noHeight && props.hideVerticalOverflow
)

provide(FIXED_VIEW_CONTEXT, {
  get flattenNested() {
    return flattened.value || props.flattenNested
  },
})
</script>
