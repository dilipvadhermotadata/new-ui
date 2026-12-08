<template>
  <div class="workflow-toolbar flex items-center absolute bottom-0 gap-[9px] h-[50px] px-4">
    <div class="toolbar-group">
      <MTooltip>
        <template #trigger>
          <MButton
            variant="transparent"
            class="small-icon-button text-(--text-color-common-primery)!"
            @click="emit('zoom-in')"
          >
            <MIcon name="zoom-in" type="fal" size="lg" />
          </MButton>
        </template>
        {{ t('zoom_in') }}
      </MTooltip>

      <span
        class="zoom-level px-[3px] text-(length:--wf-text-11) font-medium leading-[1.36em] text-(--text-color-common-primery)"
        >{{ Math.round(canvasContext.zoom * 100) }}%
      </span>

      <MTooltip>
        <template #trigger>
          <MButton
            variant="transparent"
            class="small-icon-button text-(--text-color-common-primery)!"
            @click="emit('zoom-out')"
          >
            <MIcon name="zoom-out" type="fal" size="lg" />
          </MButton>
        </template>
        {{ t('zoom_out') }}
      </MTooltip>

      <MTooltip>
        <template #trigger>
          <MButton
            variant="transparent"
            class="small-icon-button text-(--text-color-common-primery)!"
            @click="emit('reset-zoom')"
          >
            <MIcon name="fit-screen" type="fal" size="lg" />
          </MButton>
        </template>
        {{ t('fit_screen') }}
      </MTooltip>
    </div>

    <div class="toolbar-group">
      <!-- Edit history is meaningless while viewing a version; layout/zoom stay. -->
      <MTooltip v-if="!canvasContext?.viewMode">
        <template #trigger>
          <MButton
            variant="transparent"
            class="small-icon-button text-(--text-color-common-primery)!"
            @click="emit('undo')"
          >
            <MIcon name="undo-alt" type="fal" size="lg" />
          </MButton>
        </template>
        {{ t('undo') }}
      </MTooltip>
      <MTooltip v-if="!canvasContext?.viewMode">
        <template #trigger>
          <MButton
            variant="transparent"
            class="small-icon-button text-(--text-color-common-primery)!"
            @click="emit('redo')"
          >
            <MIcon name="redo" type="fal" size="lg" />
          </MButton>
        </template>
        {{ t('redo') }}
      </MTooltip>
      <MTooltip>
        <template #trigger>
          <MButton
            variant="transparent"
            class="small-icon-button text-(--text-color-common-primery)!"
            @click="emit('reset-layout')"
          >
            <MIcon name="sync" type="fal" size="lg" />
          </MButton>
        </template>
        {{ __t('reset_layout') }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { inject } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'WorkflowToolbar' })

const { t, __t } = useI18n()

const canvasContext = inject('canvasContext', () => ({}))

const emit = defineEmits(['zoom-in', 'zoom-out', 'reset-zoom', 'undo', 'redo', 'reset-layout'])
</script>

<style lang="less" scoped src="./WorkflowToolbar.less"></style>
