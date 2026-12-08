<template>
  <div>
    <div v-if="reason" class="italic text-neutral-light mt-1" data-test="tool-call-reason">
      {{ reason }}
    </div>
    <MDivider class="!mt-3 !mb-2" />

    <ToolArguments :args="args" :not-shown="notShown" />

    <MInput
      v-if="rejecting"
      v-model="note"
      type="textarea"
      :rows="2"
      :placeholder="t('rejection_note_placeholder')"
      :disabled="disabled"
      class="!mt-2"
    />

    <div class="flex justify-end mt-3">
      <template v-if="rejecting">
        <MButton class="!mr-2" variant="default" :disabled="disabled" @click="rejecting = false">{{
          t('cancel')
        }}</MButton>
        <MButton :disabled="disabled" @click="reject">{{ t('decline') }}</MButton>
      </template>
      <template v-else>
        <MButton
          class="!mr-2 button-error"
          :style="rejectStyle"
          :disabled="disabled"
          @click="rejecting = true"
        >
          <MIcon name="times" /> {{ t('decline') }}
        </MButton>
        <MButton class="button-success" :style="approveStyle" :disabled="disabled" @click="approve">
          <MIcon name="check" /> {{ t('accept') }}
        </MButton>
      </template>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getTagStyleFromColor, colors } from '@/utils/color'
import { usePreferenceComputed } from '@/state/preference'
import { useAiChat } from '../../composables/useAiChat'
import { findTool } from '../../types'
import ToolArguments from './ToolArguments.vue'

defineOptions({
  name: 'ConfirmationStep',
})

const props = defineProps({
  requirement: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['answer'])

const { t } = useI18n()
const { theme } = usePreferenceComputed()
const aiChat = useAiChat()
const rejecting = ref(false)
const note = ref('')

const toolName = computed(() => props.requirement.tool_execution?.tool_name)
const args = computed(() => props.requirement.tool_execution?.tool_args || {})
const notShown = computed(
  () => findTool(aiChat.availableTools?.value, toolName.value)?.notShownToUser || []
)
const reason = computed(() => {
  const text = args.value.tool_call_reason
  return typeof text === 'string' ? text.trim() : ''
})
const approveStyle = computed(() => getTagStyleFromColor(colors.success, theme.value))
const rejectStyle = computed(() => getTagStyleFromColor(colors.error, theme.value))

function approve() {
  emit('answer', { id: props.requirement.id, confirmed: true })
}

function reject() {
  emit('answer', {
    id: props.requirement.id,
    confirmed: false,
    note: note.value.trim() || undefined,
  })
}
</script>
