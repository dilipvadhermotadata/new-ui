<template>
  <div v-if="shown.length">
    <FlotoFormItemReadOnly v-for="(field, index) in shown" :key="index" :label="field.label">
      <div v-if="field.kind === 'list'" class="flex flex-wrap items-center">
        <MTag
          v-for="item in field.value"
          :key="String(item)"
          variant="neutral-lighter"
          :closable="false"
          class="!ml-0 !mr-1"
        >
          {{ item }}
        </MTag>
      </div>
      <div
        v-else-if="field.kind === 'nested'"
        class="flex flex-col gap-2 mt-1 pl-3 border-0 border-l border-solid border-neutral-lighter"
      >
        <ToolArguments
          v-for="(item, at) in [].concat(field.value)"
          :key="at"
          :args="item"
          :not-shown="inside(field.name)"
        />
      </div>
      <FlotoReadMore v-else :height="6 * 20">
        <div class="whitespace-normal break-normal [overflow-wrap:anywhere]">
          <div v-if="field.rich" class="message-text" v-html="field.html" />
          <template v-else>{{ field.text }}</template>
        </div>
      </FlotoReadMore>
    </FlotoFormItemReadOnly>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { sanitizeHtml } from '@/composables/useSanitize'
import { renderMarkdownSimple } from '../../utils/markdown'
import { fieldLabel } from '../../types'

defineOptions({
  name: 'ToolArguments',
})

const props = defineProps({
  args: { type: Object, default: () => ({}) },
  notShown: { type: Array, default: () => [] },
})

const HIDDEN = ['tool_call_reason', '_mcp_answer']

const { t } = useI18n()

const shown = computed(() =>
  Object.entries(props.args || {})
    .flatMap(([name, value]) =>
      isPairs(value) ? value.map((pair) => [pair.field, pair.value]) : [[name, value]]
    )
    .filter(
      ([name, value]) => !HIDDEN.includes(name) && !props.notShown.includes(name) && !isEmpty(value)
    )
    .map(([name, value]) => {
      const kind = isList(value) ? 'list' : isNested(value) ? 'nested' : 'text'
      const text = kind === 'text' ? format(value) : ''
      const rich = isRich(text)
      return {
        name,
        value,
        kind,
        label: fieldLabel(name),
        text,
        rich,
        html: rich ? richText(text) : '',
      }
    })
)

function inside(name) {
  const prefix = `${name}.`
  return props.notShown
    .filter((path) => path.startsWith(prefix))
    .map((path) => path.slice(prefix.length))
}

function isPairs(value) {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (item) =>
        item && typeof item === 'object' && Object.keys(item).sort().join() === 'field,value'
    )
  )
}

function isEmpty(value) {
  if (value == null || value === '') return true
  if (Array.isArray(value)) return value.length === 0
  return typeof value === 'object' && Object.keys(value).length === 0
}

function isList(value) {
  return Array.isArray(value) && value.every((item) => item == null || typeof item !== 'object')
}

function isNested(value) {
  const items = Array.isArray(value) ? value : [value]
  return items.every((item) => item && typeof item === 'object' && !Array.isArray(item))
}

function format(value) {
  if (typeof value === 'string') return value
  if (typeof value === 'boolean') return t(value ? 'yes' : 'no')
  if (typeof value === 'number') return String(value)
  return JSON.stringify(value, null, 2)
}

function isRich(text) {
  return /\n|<\/?[a-z][^>]*>|\*\*|__|`|^#{1,6}\s|\]\(/im.test(text)
}

function richText(text) {
  return /<\/?[a-z][^>]*>/i.test(text) ? sanitizeHtml(text) : renderMarkdownSimple(text)
}
</script>
