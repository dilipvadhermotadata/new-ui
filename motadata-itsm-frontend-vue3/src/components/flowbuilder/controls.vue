<template>
  <div>
    <div v-for="(element, key) in elements" :key="key" :size="12" class="flex flex-1 flex-col">
      <div class="control-heading">
        <h6
          class="mb-0 pb-0 pl-2 h-8 flex flex-1 items-center"
          :style="{ color: element[0].color }"
        >
          {{ tc(key) }}
        </h6>
      </div>
      <div class="flex flex-wrap p-2">
        <FlowControl
          v-for="elementItem in element"
          :key="elementItem.guid"
          :control="elementItem"
          @control-click="emit('control-click', $event)"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import GroupBy from 'lodash/groupBy'
import { useI18n } from '@/composables/useI18n'
import FlowControl from './control.vue'
import { availableControls } from './utils'
import * as Icons from './icons'

defineOptions({ name: 'FlowControls' })

const props = defineProps({
  usePadding: { type: Boolean, default: false },
  controlsTitle: { type: String, default: undefined },
  excluded: { type: Array, default: () => [] },
})

const emit = defineEmits(['control-click'])
const { tc } = useI18n()

const elements = computed(() => {
  const flowControls = availableControls
    .filter((e) => props.excluded.indexOf(e.type) === -1)
    .filter((e) => !e.disabled)
    .map((control) => ({
      ...control,
      ...(Icons[control.icon] ? { icon: Icons[control.icon] } : {}),
    }))
  return GroupBy(flowControls, 'group')
})
</script>
