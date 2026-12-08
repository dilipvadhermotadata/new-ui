<template>
  <div class="p-2">
    <div class="mb-2">
      <MInput v-model:value="searchTerm" class="search-box" :placeholder="'Search tasks'">
        <template #prefix>
          <MIcon name="search" />
        </template>
      </MInput>
    </div>
    <div v-if="!filteredTasks.length">
      <small class="text-neutral">No related tasks</small>
    </div>
    <div v-else class="flex flex-col gap-2 max-h-64 overflow-auto">
      <label v-for="t in filteredTasks" :key="t.taskId" class="flex items-center gap-2">
        <input
          type="checkbox"
          :value="t.taskId"
          :checked="internalSelected.includes(t.taskId)"
          @change="toggle(t.taskId, $event.target.checked)"
        />
        <span class="text-ellipsis">{{ t.name }}: {{ t.subject }}</span>
      </label>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'

defineOptions({ name: 'DependencySelectionList' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  tasks: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue'])

const internalSelected = ref([...(props.modelValue || [])])
const searchTerm = ref('')

watch(
  () => props.modelValue,
  (v) => {
    internalSelected.value = [...(v || [])]
  }
)

watch(
  () => props.tasks,
  () => {
    // prune selections that no longer exist
    const taskIds = new Set((props.tasks || []).map((t) => t.taskId))
    internalSelected.value = internalSelected.value.filter((id) => taskIds.has(Number(id)))
    emit('update:modelValue', internalSelected.value)
  }
)

const filteredTasks = computed(() => {
  const term = (searchTerm.value || '').toLowerCase()
  if (!term) return props.tasks || []
  return (props.tasks || []).filter((t) => {
    const a = `${t.name || ''} ${t.subject || ''}`.toLowerCase()
    return a.indexOf(term) >= 0
  })
})

const toggle = (id, checked) => {
  const set = new Set(internalSelected.value)
  const val = Number(id)
  if (checked) set.add(val)
  else set.delete(val)
  internalSelected.value = Array.from(set)
  emit('update:modelValue', internalSelected.value)
}
</script>
