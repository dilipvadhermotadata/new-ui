<template>
  <MAlert
    class="!bg-[color-mix(in_srgb,var(--secondary-red)_8%,transparent)] !border !border-[color-mix(in_srgb,var(--secondary-red)_30%,transparent)]"
    type="error"
    :show-icon="true"
    :closable="false"
    banner
  >
    <template #icon>
      <MIcon name="times-circle" size="lg" class="text-error mx-1" />
    </template>
    <div class="text-sm font-medium text-error">
      {{ t('tool_execution_failed') }}
    </div>
    <div class="text-xs mt-0.5">
      {{ errorMessage }}
    </div>
  </MAlert>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ErrorResultRenderer',
})

const props = defineProps({
  result: {
    type: [Object, String],
    default: null,
  },
})

const { t } = useI18n()

// Extract the error message from the result
const errorMessage = computed(() => {
  const r = props.result
  if (!r) return t('unknown_error_occurred')

  // If it's a string, try to extract error message
  if (typeof r === 'string') {
    // Check for MCP TextContent format: "Error from MCP tool '...': [TextContent(type='text', text='...'...)]"
    const textContentMatch = r.match(/text='([^']+)'/)
    if (textContentMatch) {
      return textContentMatch[1]
    }

    // Check for "Error from MCP tool 'toolname': message" format
    const mcpErrorMatch = r.match(/Error from MCP tool '[^']+': (.+)/)
    if (mcpErrorMatch) {
      // If the message part is a TextContent array, we already handled it above
      // Otherwise return the message
      return mcpErrorMatch[1].includes('TextContent')
        ? t('tool_execution_failed')
        : mcpErrorMatch[1]
    }

    // Try to parse as JSON
    try {
      const parsed = JSON.parse(r)
      // Extract userMessage or message from parsed JSON
      if (parsed.userMessage) return parsed.userMessage
      if (parsed.message) return parsed.message
      // Check for status: "error" format with error_message
      if (parsed.status === 'error' && parsed.error_message) {
        return parsed.error_message || t('tool_execution_failed')
      }
      if (parsed.error)
        return typeof parsed.error === 'string' ? parsed.error : JSON.stringify(parsed.error)
      if (parsed['Error from MCP tool']) return parsed['Error from MCP tool']
      return r
    } catch {
      // Not JSON, return as-is if it contains useful info, otherwise use translation
      if (r.length < 200 && !r.includes('TextContent')) return r
      return t('tool_execution_failed')
    }
  }

  // If it's an object, try to extract the error message
  if (typeof r === 'object') {
    // Check for userMessage (API error format)
    if (r.userMessage) return r.userMessage
    // Check for message
    if (r.message) return r.message
    // Check for status: "error" format with error_message
    if (r.status === 'error' && r.error_message) {
      return r.error_message || t('tool_execution_failed')
    }
    // Check for "Error from MCP tool" key
    if (r['Error from MCP tool']) return r['Error from MCP tool']
    // Check for error field
    if (r.error) return typeof r.error === 'string' ? r.error : JSON.stringify(r.error)
    // Fallback to stringified result
    return JSON.stringify(r, null, 2)
  }

  return String(r)
})
</script>
