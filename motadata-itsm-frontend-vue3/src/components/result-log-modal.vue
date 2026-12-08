<template>
  <MModal :open="open" :width="820" centered @cancel="handleClose">
    <template #title>
      <div class="flex items-center gap-2">
        <span v-if="resourceName" class="resource-name-pill">
          {{ resourceName }}
        </span>
        <span class="font-semibold">{{ title }}</span>
      </div>
    </template>
    <div v-if="text" class="relative">
      <div class="absolute top-2 right-2 z-10">
        <MTooltip>
          <template #trigger>
            <MButton
              shape="circle"
              size="sm"
              variant="neutral-lighter"
              :shadow="false"
              :aria-label="t('copy_to_clipboard')"
              @click="handleCopy"
            >
              <MIcon :name="copied ? 'check' : 'copy'" />
            </MButton>
          </template>
          {{ copied ? t('copied') : t('copy_to_clipboard') }}
        </MTooltip>
      </div>
      <pre
        class="m-0 py-3 pl-3 pr-12 max-h-[55vh] overflow-auto rounded border border-neutral-light bg-neutral-lightest font-mono text-sm leading-relaxed whitespace-pre"
        >{{ text }}</pre
      >
    </div>
    <div
      v-else
      class="flex flex-col items-center justify-center py-12 border border-dashed border-neutral-light rounded"
    >
      <MIcon name="info-circle" size="xl" class="text-neutral-light mb-2" />
      <div class="text-sm text-neutral">{{ t('no_result_available') }}</div>
    </div>
    <template #footer>
      <MButton variant="default" @click="handleClose">{{ t('close') }}</MButton>
    </template>
  </MModal>
</template>
<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { copyToClipboard } from '@/utils/copy-to-clipboard'

defineOptions({ name: 'ResultLogModal' })

const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
  resourceName: { type: String, default: '' },
  text: { type: String, default: '' },
})

const emit = defineEmits(['close'])

const { t } = useI18n()

const copied = ref(false)

watch(
  () => props.open,
  () => {
    copied.value = false
  }
)

function handleClose() {
  copied.value = false
  emit('close')
}

function handleCopy() {
  if (!props.text) return
  copied.value = Boolean(copyToClipboard(props.text))
  if (copied.value) {
    setTimeout(() => (copied.value = false), 1500)
  }
}
</script>
