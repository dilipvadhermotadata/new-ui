<template>
  <div>
    <slot
      name="trigger"
      :expand="expand"
      :collapse="collapse"
      :toggle="toggle"
      :expanded="expanded"
    />
    <FlotoExpand>
      <div v-if="expanded">
        <slot :toggle="toggle" :expand="expand" :collapse="collapse" :expanded="expanded" />
      </div>
    </FlotoExpand>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'

defineOptions({
  name: 'FlotoExpandableView',
})

// Props
const props = defineProps({
  defaultExpanded: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

// Reactive state
const expanded = ref(props.defaultExpanded)

// Methods
const expand = () => {
  if (!expanded.value) {
    expanded.value = true
    emit('change', true)
  }
}

const collapse = () => {
  if (expanded.value) {
    expanded.value = false
    emit('change', false)
  }
}

const toggle = () => {
  expanded.value ? collapse() : expand()
}

defineExpose({
  expand,
  collapse,
  toggle,
})

watch(
  () => props.defaultExpanded,
  (val) => {
    expanded.value = val
  }
)

onMounted(() => {
  emit('change', expanded.value)
})
</script>
