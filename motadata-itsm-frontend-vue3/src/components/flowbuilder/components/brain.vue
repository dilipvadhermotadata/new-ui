<template>
  <div
    class="brain"
    :style="{
      width: `${brainConfig.WIDTH}px`,
      height: `${brainConfig.HEIGHT}px`,
      top: `${currentBrain.y}px`,
      left: `${currentBrain.x}px`,
    }"
    :class="{
      dragover: tryToDrop,
      'allow-drop': allowToDrop,
      'deny-drop': !allowToDrop,
    }"
  >
    <div class="brain-container">
      <div
        class="calling brain-item"
        @drop="drop($event)"
        @dragover="allowDrop($event)"
        @click="handleBrainClick"
        @dragenter.stop="dragenter"
        @dragleave.stop="dragleave"
      >
        <div class="text-ellipsis flex items-center name-container" :title="currentBrain.data.name">
          <div
            class="icon-container"
            :style="{
              background: hexToRgbA(currentControl?.color, 0.2),
              color: currentControl?.color,
            }"
          >
            <MIcon :name="currentControl?.icon" class="icon" />
          </div>
          <div class="flex-1 text-ellipsis">
            {{ currentBrain.data.name }}
          </div>
        </div>
      </div>
      <div class="brain-bottom-action">
        <div
          v-if="
            canDelete &&
            [chatBrainType.ERROR_RESPONSE, chatBrainType.SUCESS_RESPONSE].indexOf(
              brain.data.type
            ) === -1
          "
          class="remove-action"
          @click="showRemoveConfirmModal = true"
        >
          <MTooltip>
            <template v-slot:trigger>
              <MIcon name="trash-alt" size="lg" class="remove-icon" />
            </template>
            {{ t('delete') }}
          </MTooltip>
        </div>
      </div>
    </div>
    <FlotoConfirmModal
      :open="showRemoveConfirmModal"
      @hide="showRemoveConfirmModal = false"
      @confirm="handleRemove"
      @cancel="showRemoveConfirmModal = false"
    >
      <template v-slot:icon>
        <MIcon name="check" class="w-full text-secondary-green" size="2x" />
      </template>
      <template v-slot:message>
        {{ t('confirm_remove_item', { item: t('node') }) }}
      </template>
    </FlotoConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { generateId } from '@/utils/id'
import { hexToRgbA } from '@/utils/color'
import {
  allowedMultipleChildBrains,
  disAllowedChildren,
  dropOnlyOnLast,
  chatBrainType,
} from '@/data/ai-bot'
import { brainConfig, getBrainPosition, availableControls } from '../utils'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'Brain' })

const props = defineProps({
  brain: { type: Object, required: true },
  canDelete: { type: Boolean, default: false },
})

const canvasContext = inject('canvasContext')
const { t } = useI18n()

const tryToDrop = ref(false)
const allowToDrop = ref(false)
const showRemoveConfirmModal = ref(false)

const currentBrain = computed(() => getBrainPosition(props.brain))

const currentControl = computed(() => {
  return availableControls
    .concat([
      {
        guid: generateId(),
        group: 'ask_question',
        title: 'user text',
        type: 'start',
        name: 'Start',
        icon: 'flag',
        color: '#89c540',
      },
    ])
    .find((c) => c.type === currentBrain.value.data.type)
})

function drop(event) {
  const data = canvasContext.dragingControl
  tryToDrop.value = false
  canvasContext.dropBrain(data.control, currentBrain.value)
}

function allowDrop(ev) {
  allowToDrop.value = true
  const dragingControl = canvasContext.dragingControl.control
  if (dropOnlyOnLast.indexOf(dragingControl.type) >= 0) {
    if (currentBrain.value.children && currentBrain.value.children.length) {
      return
    }
  }
  if (disAllowedChildren.indexOf(currentBrain.value.data.type) >= 0) {
    return
  }
  ev.preventDefault()
}

function handleBrainClick() {
  canvasContext.setCurrentActiveBrain(props.brain.data)
}

function dragenter() {
  tryToDrop.value = true
}

function dragleave() {
  tryToDrop.value = false
}

function handleRemove() {
  canvasContext.removeFlowBrain(currentBrain.value)
}
</script>

<style lang="less" scoped>
@keyframes play {
  0% {
    transform: scale(1);
  }
  15% {
    box-shadow: 0 0 0 5px rgba(137, 197, 64, 0.4);
  }
  25% {
    box-shadow:
      0 0 0 15px rgba(137, 197, 64, 0.4),
      0 0 0 30px rgba(137, 197, 64, 0.2);
  }
}

.brain {
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  position: absolute;

  .brain-container {
    display: flex;
    flex-direction: column;
    flex: 1;
    border-radius: 0.25rem;
    justify-content: center;
    align-items: center;
    height: 100%;
  }

  .brain-bottom-action {
    position: absolute;
    top: 0;
    cursor: pointer;
    opacity: 0;
  }

  &:hover,
  &.dragover.allow-drop,
  &.dragover.deny-drop {
    .brain-bottom-action {
      opacity: 1;
    }
  }

  &.dragover.allow-drop {
    & .calling {
      animation: play 2s ease infinite;
      backface-visibility: hidden;
    }
  }

  &::after {
    position: absolute;
    top: -40px;
    left: -40px;
    z-index: -1;
    display: block;
    width: calc(100% + 80px);
    height: calc(100% + 80px);
    content: '';
  }

  .remove-action {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 30px;
    height: 30px;
    background-color: var(--secondary-red);
    border-radius: 50%;

    .remove-icon {
      color: var(--white-regular);
    }
  }

  .brain-item {
    display: flex;
    align-items: center;
    border-radius: 0.25rem;
    width: 180px;
    background: var(--page-background-color);
    border: 1px solid var(--primary);

    & .icon-container {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
      margin-right: 0.5rem;
      width: 40px;
      height: auto;
      font-size: 14px;
      border-radius: 0.25rem 0 0 0.25rem;
    }

    .icon {
      width: 30px;
      height: auto;
      opacity: 1;
    }
  }
}
</style>
