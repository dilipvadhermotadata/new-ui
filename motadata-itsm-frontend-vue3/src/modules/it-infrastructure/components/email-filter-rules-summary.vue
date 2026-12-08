<template>
  <div v-if="hasAnyValue">
    <h6>{{ tc('filter', 2) }}</h6>
    <MRow :gutter="12">
      <MCol v-for="group in groups" :key="group.key" :size="6">
        <div
          :id="`email-filter-summary-${group.key}`"
          class="h-full p-3 rounded-lg border border-solid border-neutral-lighter"
        >
          <div class="flex items-center gap-1.5 mb-2 text-[13px] font-medium text-regular">
            <MIcon :name="group.icon" class="text-neutral-light" />
            {{ t(group.key) }}
          </div>
          <template v-if="group.rows.length">
            <FlotoFormItem
              v-for="row in group.rows"
              :key="row.key"
              :label="row.label"
              class="last:!mb-0"
            >
              <div class="flex flex-wrap gap-1">
                <MTag
                  v-for="value in row.values"
                  :key="value"
                  variant="neutral-lighter"
                  :closable="false"
                >
                  {{ value }}
                </MTag>
              </div>
            </FlotoFormItem>
          </template>
          <span v-else class="text-neutral-light">---</span>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'EmailFilterRulesSummary' })

const props = defineProps({
  emailFilter: { type: Object, default: undefined },
  // Subject keywords are Ignore-only and Incoming-only (ignoreKeywords).
  showKeywords: { type: Boolean, default: false },
})

const { t, tc } = useI18n()

const rowsOf = (fields) =>
  fields
    .map((field) => ({ ...field, values: props.emailFilter?.[field.key] || [] }))
    .filter((row) => row.values.length)

const groups = computed(() => [
  {
    key: 'allow',
    icon: 'envelope',
    rows: rowsOf([
      { key: 'allowEmails', label: tc('email', 2) },
      { key: 'allowDomains', label: tc('domain', 2) },
    ]),
  },
  {
    key: 'ignore',
    icon: 'ban',
    rows: rowsOf([
      { key: 'ignoreEmails', label: tc('email', 2) },
      { key: 'ignoreDomains', label: tc('domain', 2) },
      ...(props.showKeywords ? [{ key: 'ignoreKeywords', label: tc('keyword', 2) }] : []),
    ]),
  },
])

const hasAnyValue = computed(() => groups.value.some((group) => group.rows.length))
</script>
