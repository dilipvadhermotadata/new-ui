<template>
  <FlotoAnchorLink :aria-label="tc('assign_dynamic_variable')" @click="trigger">
    <slot>
      <MTooltip placement="bottomLeft">
        <template v-slot:trigger>
          <MIcon name="plus" :disabled="disabled" />
        </template>
        {{ tc('assign_dynamic_variable') }}
      </MTooltip>
    </slot>
    <FlotoDrawer ref="drawer" :open="isDrawerOpen" @hide="isDrawerOpen = false">
      <template v-slot:title>
        {{ tc('assign_dynamic_variable') }}
      </template>
      <DynamicVariableList @selection-change="handleSelectionChange" />
      <template v-slot:actions="{ hide }">
        <MButton
          variant="primary"
          class="ml-2"
          :disabled="!selectedItems.length"
          @click="handleAddSelection"
        >
          {{ tc('add') }}
        </MButton>
        <MButton variant="default" class="ml-2" @click="hide">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DynamicVariableList from './dynamic-variable-list.vue'

defineOptions({ name: 'DynamicVariableDrawer' })

const props = defineProps({
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['change'])

const { tc } = useI18n()

const isDrawerOpen = ref(false)
const selectedItems = ref([])

function trigger() {
  if (props.disabled) {
    return
  }
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function handleSelectionChange(items) {
  selectedItems.value = items
}

function handleAddSelection() {
  if (!selectedItems.value.length) return
  emit('change', selectedItems.value[0].variableName)
  isDrawerOpen.value = false
  selectedItems.value = []
}
</script>
