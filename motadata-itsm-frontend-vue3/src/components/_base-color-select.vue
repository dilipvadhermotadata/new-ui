<template>
  <MDropdown v-model:open="open" placement="bottomLeft" :get-popup-container="getPopupContainer">
    <template #trigger>
      <MButton variant="outline" :shadow="false" class="w-full">
        <span
          class="flex-none size-3 rounded-sm border border-line"
          :style="{ background: modelValue || DEFAULT_COLOR.bg }"
        />
        <span class="flex-1 min-w-0 truncate text-left">{{
          selectedPreset?.label || modelValue || t('default')
        }}</span>
        <MIcon name="chevron-down" size="md" class="text-muted" />
      </MButton>
    </template>
    <template #menu>
      <div class="flex rounded-md bg-page shadow-popover">
        <MMenu
          class="w-40 py-1 !border-0 !border-r !border-line !bg-transparent !shadow-none"
          :selectable="false"
        >
          <MMenuItem v-for="preset in presets" :key="preset.id" @click="pick(preset.value)">
            <span class="flex items-center gap-2">
              <span
                class="flex-none size-3 rounded-sm border border-line"
                :style="{ background: preset.color }"
              />
              <span class="flex-1" :class="{ 'text-primary': preset === selectedPreset }">
                {{ preset.label }}
              </span>
              <MIcon v-if="preset === selectedPreset" name="check" size="xs" class="text-primary" />
            </span>
          </MMenuItem>
        </MMenu>
        <!-- custom colour: the draft only lands on Apply -->
        <div class="flex flex-col gap-3 p-3">
          <ChromePicker v-model:tinyColor="draft" :formats="['hex', 'rgb']" class="color-select" />
          <div class="flex justify-end gap-2">
            <MButton variant="default" size="small" @click="open = false">{{
              t('cancel')
            }}</MButton>
            <MButton size="small" @click="pick(customValue)">{{ t('apply') }}</MButton>
          </div>
        </div>
      </div>
    </template>
  </MDropdown>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ChromePicker, tinycolor } from 'vue-color'
import { useI18n } from '@/composables/useI18n'
import { DEFAULT_COLOR } from '@/utils/color'

defineOptions({ name: 'FlotoColorSelect' })

/** `modelValue` is the picked colour: hex, or rgba once it carries transparency; '' is the default. */
const props = defineProps({
  modelValue: { type: String, default: undefined },
  // beside the trigger by default, so inside a drawer or modal it never counts as an outside click
  getPopupContainer: {
    type: Function,
    default: (trigger) => trigger?.parentElement || document.body,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const { t } = useI18n()

const PRESETS = [
  { id: 'default', token: DEFAULT_COLOR.token, empty: true },
  { id: 'gray', token: '--neutral-lighter' },
  { id: 'green', token: '--secondary-green' },
  { id: 'blue', token: '--primary' },
  { id: 'yellow', token: '--secondary-yellow' },
  { id: 'orange', token: '--secondary-orange' },
  { id: 'red', token: '--secondary-red' },
]

const open = ref(false)
const draft = ref(tinycolor())

const readVar = (name) => getComputedStyle(document.body).getPropertyValue(name).trim()

// tokens change with the theme, so they are read each time the picker opens
const presets = ref([])
watch(
  open,
  (isOpen) => {
    if (!isOpen) return
    presets.value = PRESETS.map(({ id, token, empty }) => {
      const color = readVar(token)
      return {
        id,
        label: t(id),
        color: `var(${token})`,
        value: empty ? '' : tinycolor(color).toHexString(),
      }
    })
    draft.value = tinycolor(props.modelValue || readVar(DEFAULT_COLOR.token) || '#7fa8d9')
  },
  { immediate: true }
)

const selectedPreset = computed(() =>
  presets.value.find((p) => p.value.toLowerCase() === (props.modelValue || '').toLowerCase())
)

const customValue = computed(() =>
  draft.value.getAlpha() < 1 ? draft.value.toRgbString() : draft.value.toHexString()
)

const pick = (value) => {
  open.value = false
  if (value === (props.modelValue || '')) return
  emit('update:modelValue', value)
  emit('change', value)
}
</script>

<style lang="less" scoped>
// vue-color's own theme is driven by these vars; point them at ours
.color-select {
  --vc-body-bg: transparent;
  --vc-input-bg: var(--page-background-color);
  --vc-input-text: var(--page-text-color);
  --vc-input-label: var(--neutral-light);
  --vc-input-border: var(--border-color);
  --vc-chrome-toggle-btn-highlighted: transparent;

  &.vc-chrome-picker {
    box-shadow: none;
  }
}
</style>
