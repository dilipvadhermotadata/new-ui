<template>
  <FlotoScrollView class="flex-1">
    <div class="px-2 py-2">
      <!-- Header Section -->
      <div class="flex items-center justify-between mb-4">
        <div>
          <h6 class="mb-0 font-500">
            {{ t('custom_patterns_regex_library') }}
          </h6>
          <p class="text-sm text-neutral-light mb-2">
            {{ t('default_preloaded_patterns') }}
          </p>
        </div>
        <MButton
          v-if="!disabled"
          variant="primary"
          class="!flex items-center !w-8 justify-center"
          @click="addPattern"
        >
          <MIcon name="plus" />
        </MButton>
      </div>

      <!-- Table Section using MultipleFormItem -->
      <FlotoCrudContainer
        :fetch-fn="fetchPatterns"
        :columns="tableColumns"
        :show-no-data="false"
        :paging="false"
        :as-table="false"
      >
        <template #list-items="{ items }">
          <div class="pattern-table-wrapper">
            <table class="w-full pattern-table" style="border-collapse: collapse">
              <thead>
                <tr>
                  <td class="font-medium text-sm pb-2 text-center"></td>
                  <td class="font-medium text-sm pb-2">
                    {{ t('pattern_name') }}
                  </td>
                  <td class="font-medium text-sm pb-2">
                    {{ t('pattern') }}
                  </td>
                  <td class="font-medium text-sm pb-2">
                    {{ t('description') }}
                  </td>
                  <td class="font-medium text-sm pb-2">
                    {{ t('scope') }}
                  </td>
                  <td class="font-medium text-sm pb-2">
                    {{ t('mode') }}
                  </td>
                  <td class="font-medium text-sm pb-2 text-center"></td>
                </tr>
              </thead>
              <MultipleFormItem
                v-model="patterns"
                as-table
                :can-add="false"
                :default-data="{
                  name: '',
                  pattern: '',
                  description: '',
                  scope: 'input',
                  mode: 'mask',
                  enabled: true,
                  isNew: true,
                }"
              >
                <template #default="{ item, remove, update }">
                  <tr :class="{ 'new-pattern-row': item.isNew }" class="pattern-row">
                    <!-- Switch (Enabled) -->
                    <td class="text-center">
                      <div class="cell-action-wrap">
                        <MSwitch
                          :checked="item.enabled !== undefined ? item.enabled : true"
                          size="small"
                          :disabled="disabled"
                          @update:checked="(val) => update({ enabled: val })"
                        />
                      </div>
                    </td>

                    <!-- Pattern Name -->
                    <td>
                      <FlotoFormItem
                        :vid="`pattern-name-${item.guid}`"
                        :model-value="item.name || ''"
                        :placeholder="t('enter_name')"
                        size="small"
                        rules="required"
                        class="w-full mb-0"
                        :hide-message="false"
                        :disabled="disabled"
                        @update:model-value="(val) => update({ name: val })"
                        @blur="handlePatternBlur(item, update)"
                      />
                    </td>

                    <!-- Regex -->
                    <td>
                      <FlotoFormItem
                        :vid="`pattern-regex-${item.guid}`"
                        :model-value="item.pattern || ''"
                        :placeholder="t('enter_regex') || 'Enter Regex'"
                        size="small"
                        class="w-full mb-0"
                        rules="required|valid_regex"
                        :hide-message="false"
                        :disabled="disabled"
                        @update:model-value="(val) => update({ pattern: val })"
                        @blur="handlePatternBlur(item, update)"
                      />
                    </td>

                    <!-- Description -->
                    <td>
                      <FlotoFormItem
                        :vid="`pattern-desc-${item.guid}`"
                        :model-value="item.description || ''"
                        :placeholder="t('enter_description') || 'Enter Description'"
                        size="small"
                        rules="required"
                        class="w-full mb-0"
                        :hide-message="false"
                        :disabled="disabled"
                        @update:model-value="(val) => update({ description: val })"
                        @blur="handlePatternBlur(item, update)"
                      />
                    </td>

                    <!-- Scope -->
                    <td>
                      <FlotoFormItem
                        :vid="`pattern-scope-${item.guid}`"
                        :model-value="item.scope || ''"
                        size="small"
                        class="w-full mb-0"
                        :hide-message="true"
                        :disabled="disabled"
                        @update:model-value="(val) => update({ scope: val })"
                      >
                        <FlotoDropdownPicker
                          :model-value="item.scope"
                          :options="scopeOptions"
                          size="small"
                          :placeholder="t('select') || 'Select'"
                          class="w-full"
                          as-input
                          :allow-clear="false"
                          :disabled="disabled"
                          @update:model-value="(val) => update({ scope: val })"
                        />
                      </FlotoFormItem>
                    </td>

                    <!-- Action -->
                    <td>
                      <FlotoFormItem
                        :vid="`pattern-mode-${item.guid}`"
                        :model-value="item.mode || ''"
                        size="small"
                        class="w-full mb-0"
                        :hide-message="true"
                        :disabled="disabled"
                        @update:model-value="(val) => update({ mode: val })"
                      >
                        <FlotoDropdownPicker
                          :model-value="item.mode"
                          :options="actionOptions"
                          size="small"
                          :placeholder="t('select') || 'Select'"
                          class="w-full"
                          as-input
                          :allow-clear="false"
                          :disabled="disabled"
                          @update:model-value="(val) => update({ mode: val })"
                        />
                      </FlotoFormItem>
                    </td>

                    <!-- Delete Button -->
                    <td class="text-center">
                      <div class="cell-action-wrap">
                        <MButton
                          v-if="!disabled"
                          variant="transparent"
                          class="small-icon-button"
                          aria-label="Remove pattern"
                          @click="remove"
                        >
                          <MIcon name="trash-alt" size="md" class="text-secondary-red" />
                        </MButton>
                      </div>
                    </td>
                  </tr>
                </template>
              </MultipleFormItem>
            </table>
          </div>
        </template>
      </FlotoCrudContainer>
    </div>
  </FlotoScrollView>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, watch } from 'vue'
import { generateId } from '@/utils/id'
import MultipleFormItem from '@/components/multiple-form-item.vue'

defineOptions({ name: 'AdvancePiiTab' })

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  disabled: {
    type: Boolean,
    default: false,
  },
})

const { t } = useI18n()

const emit = defineEmits(['update:modelValue'])

// Flag to prevent circular updates
let isInternalUpdate = false

// Scope options
const scopeOptions = computed(() => [
  { label: t('input'), value: 'input' },
  { label: t('output'), value: 'output' },
  { label: t('both'), value: 'both' },
])

// Action options
const actionOptions = computed(() => [
  { label: t('mask'), value: 'mask' },
  { label: t('block'), value: 'block' },
])

const patterns = ref([])

// Table columns (for FlotoCrudContainer)
const tableColumns = computed(() => [
  { name: t('enabled') || 'Enabled', key: 'enabled' },
  { name: t('pattern_name') || 'Pattern Name', key: 'name' },
  { name: t('pattern') || 'Regex', key: 'pattern' },
  { name: t('description') || 'Description', key: 'description' },
  { name: t('scope') || 'Scope', key: 'scope' },
  { name: t('mode') || 'Action', key: 'mode' },
  { name: t('mode') || 'Action', key: 'actions', width: '120px' },
])

// Fetch patterns (for FlotoCrudContainer - returns empty since we manage data locally)
function fetchPatterns(limit, offset) {
  return Promise.resolve({
    data: [],
    total: 0,
  })
}

// Default empty row shown when there are no patterns
function getDefaultEmptyRow() {
  return [
    {
      guid: generateId(),
      name: '',
      pattern: '',
      description: '',
      scope: 'input',
      mode: 'mask',
      enabled: true,
      isNew: true,
    },
  ]
}

// Watch incoming modelValue to initialize patterns (from parent)
watch(
  () => props.modelValue,
  (newValue) => {
    if (isInternalUpdate) {
      return
    }
    // Transform from API format to local format
    const incoming = newValue || []
    const mapped = incoming.map((item) => ({
      guid: item.id || generateId(),
      name: item.name || '',
      pattern: item.pattern || '',
      description: item.description || '',
      scope: item.scope || 'input',
      mode: item.mode || 'mask',
      enabled: item.enabled,
      isNew: false,
    }))
    // Show at least one row when opening (empty row if no data)
    patterns.value = mapped.length > 0 ? mapped : getDefaultEmptyRow()
  },
  { immediate: true }
)

// Watch patterns and emit updates
watch(
  patterns,
  (newPatterns) => {
    const patternsForParent = newPatterns.map((p) => ({
      name: p.name,
      pattern: p.pattern,
      description: p.description,
      scope: p.scope,
      mode: p.mode,
      enabled: p.enabled,
      type: 'advanced',
    }))
    isInternalUpdate = true
    emit('update:modelValue', patternsForParent)
    Promise.resolve().then(() => {
      isInternalUpdate = false
    })
  },
  { deep: true }
)

// Handle pattern blur - mark as not new if fields are filled
function handlePatternBlur(item, update) {
  if (item.isNew && item.name && item.pattern && item.description) {
    update({ isNew: false })
  }
}

function addPattern() {
  patterns.value = [
    {
      guid: generateId(),
      name: '',
      pattern: '',
      description: '',
      scope: 'input',
      mode: 'mask',
      enabled: true,
      isNew: true,
    },
    ...patterns.value,
  ]
}
</script>

<style scoped>
.pattern-table-wrapper {
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 6px;
  overflow: hidden;
}

.pattern-table {
  border-spacing: 0;
}

.pattern-table thead td {
  border-bottom: 1px solid var(--border-color, #e5e7eb);
  padding: 8px;
  vertical-align: middle;
}

.pattern-table tbody tr {
  border-bottom: 1px solid var(--border-color, #e5e7eb);
}

.pattern-table tbody tr:last-child {
  border-bottom: none;
}

.pattern-table tbody td {
  padding: 8px;
  vertical-align: top;
}

/* Align switch and delete with middle of input row (same height as small input) */
.cell-action-wrap {
  min-height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Remove form item bottom margin; error message will grow row downward */
.pattern-table tbody td :deep(.ant-form-item),
.pattern-table tbody td > * {
  margin-bottom: 0;
}

/* Keep error message below input so it expands row downward, never pushes field up */
.pattern-table tbody td :deep(.ant-form-item-explain) {
  margin-top: 2px;
  min-height: 0;
}
</style>
