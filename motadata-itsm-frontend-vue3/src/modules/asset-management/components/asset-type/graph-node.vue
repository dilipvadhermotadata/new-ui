<template>
  <div
    class="ci-relationship-node-box flex items-center"
    :class="{ 'selected-node': selected }"
    style="width: 200px; height: 40px"
    :title="`${node.label}`"
  >
    <CustomIcon v-if="node.icon" :name="node.icon" class="mr-3" size="lg" />
    <div class="min-w-0 flex-1 text-ellipsis">
      {{ node.label }}
    </div>
    <div class="ml-3">
      <div v-if="isNodeDeletable" title="Delete Relation">
        <MIcon id="delete-relation" size="lg" name="trash-alt" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import CustomIcon from '@/components/custom-icon/custom-icon.vue'

defineOptions({ name: 'GraphNode' })

const props = defineProps({
  node: { type: Object, required: true },
  selected: { type: Boolean, default: false },
})

const isNodeDeletable = computed(() => {
  return Boolean(props.node.relationId) && props.node.refId === props.node.mainSourceId
})
</script>
