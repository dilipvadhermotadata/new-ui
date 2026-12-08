<template>
  <MDropdown v-model:open="open" placement="bottomRight">
    <template #trigger>
      <!-- native title, not MTooltip: an MTooltip wrapping this dropdown's trigger
           mispositions its overlay and fights the menu for the same pointer -->
      <!-- sized and bordered like the other header buttons; the ticket header keeps the shared look -->
      <SplitButton
        :open="open"
        variant="neutral-lighter"
        :caret-label="t('auto_refresh_interval')"
        :title="t('refresh')"
        @click="handleRefresh"
        @toggle="open = !open"
      >
        <!-- ponytail: widgets refetch independently with no aggregate loading signal, so this is
             one spin per click rather than "until loaded" -->
        <MIcon
          name="sync"
          size="md"
          :class="{ 'animate-[spin_0.8s_ease-in-out]': spinning }"
          @animationend="spinning = false"
        />
        <template #caret>{{ selectedLabel }}</template>
      </SplitButton>
    </template>
    <template #menu>
      <MMenu class="p-1" :selectable="false">
        <MMenuItem
          v-for="option in refreshOptions"
          :key="option.key"
          :class="{ 'text-primary font-semibold': option.key === modelValue }"
          @click="select(option)"
        >
          {{ option.text }}
        </MMenuItem>
      </MMenu>
    </template>
  </MDropdown>
</template>

<script setup>
import { ref, computed, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SplitButton from '@/components/split-button/split-button.vue'
import { getAutoRefreshOptions } from '../helpers/data-filters'

defineOptions({ name: 'AutoRefreshPicker' })

const props = defineProps({
  // minutes between refreshes; 0 is off
  modelValue: { type: Number, default: 0 },
})

const emit = defineEmits(['update:modelValue', 'change', 'refresh'])

const { t } = useI18n()

const open = ref(false)
const refreshOptions = getAutoRefreshOptions(t)

const selectedLabel = computed(() => (props.modelValue ? `${props.modelValue}m` : t('none')))

// SplitButton declares a `click` emit, so a-dropdown's own trigger handler binds to
// that half alone: the caret has to drive `open` itself, and the refresh half has to
// undo the open its click causes.
const spinning = ref(false)

const handleRefresh = () => {
  spinning.value = true
  emit('refresh')
  nextTick(() => {
    open.value = false
  })
}

const select = (option) => {
  open.value = false
  if (option.key === props.modelValue) return
  emit('update:modelValue', option.key)
  emit('change', option.key)
}
</script>

