<template>
  <div class="control-container" :data-field-type="control.type" @click="handleClick">
    <div
      class="control icon-container"
      :data-field-type="control.isSystemControl ? 'system' : control.type"
      draggable="true"
      @dragstart="handleDragStart"
      @dragend="handleDragEnd"
    >
      <div
        class="wrap"
        :style="{
          background: hexToRgbA(control.color, 0.2),
          color: control.color,
        }"
      >
        <MIcon :name="control.icon" size="sm" class="icon" />
      </div>
      <div class="md-text-xs font-normal text-center leading-tight">
        {{ tc(control.name) }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { inject } from 'vue'
import { hexToRgbA } from '@/utils/color'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'FlowControl' })

const props = defineProps({
  control: { type: Object, required: true },
  systemControl: { type: Boolean, default: false },
})

const emit = defineEmits(['control-click'])
const canvasContext = inject('canvasContext')
const { tc } = useI18n()

function handleClick() {
  emit('control-click', props.control)
}

function handleDragStart(event) {
  canvasContext.setDragingControl(event, props.control)
}

function handleDragEnd() {
  canvasContext.setDragingControl()
}
</script>
