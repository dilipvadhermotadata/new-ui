<template>
  <div>
    <MDivider class="!mt-3 !mb-2" />

    <div v-if="loading" class="text-neutral-light py-2">{{ t('loading') }}</div>

    <FlotoForm v-else layout="vertical" :show-notification="false" @submit="submit">
      <div
        v-for="request in requests"
        :key="request.key"
        class="mb-3 last:mb-0"
        data-test="tool-question"
      >
        <div class="font-semibold mb-2 break-words">{{ request.message }}</div>

        <template v-for="field in request.fields" :key="field.name">
          <template v-if="field.kind === 'matches'">
            <MRadioGroup
              :model-value="other[field.id] ? OTHER : values[field.id]"
              class="!flex !flex-col"
              :disabled="disabled"
              @update:model-value="(value) => pick(field, value)"
            >
              <MRadio
                v-for="match in field.matches"
                :key="match.id"
                :value="match.id"
                class="!mb-1"
              >
                {{ match.label }}
              </MRadio>
              <MRadio :value="OTHER" class="!mb-1">{{ t('none_of_these') }}</MRadio>
            </MRadioGroup>
            <FlotoFormItem
              v-if="other[field.id]"
              v-model="values[field.id]"
              rules="required"
              :validation-label="field.named"
            >
              <FlotoValueInput
                v-model="values[field.id]"
                :input-type="field.inputType"
                :module-name="field.module"
                :options="options(field)"
                :disabled="disabled"
                :as-input="true"
                status="published"
                class="w-full"
                searchable
              />
            </FlotoFormItem>
          </template>

          <FlotoFormItem
            v-else-if="field.kind === 'radios'"
            v-model="values[field.id]"
            :label="field.title"
            :rules="field.rules"
            :validation-label="field.named"
          >
            <MRadioGroup v-model="values[field.id]" class="!flex !flex-col" :disabled="disabled">
              <MRadio
                v-for="option in field.options"
                :key="option.value"
                :value="option.value"
                class="!mb-1"
              >
                {{ option.label }}
              </MRadio>
            </MRadioGroup>
          </FlotoFormItem>

          <FlotoFormItem
            v-else-if="field.kind === 'picker'"
            v-model="values[field.id]"
            :label="field.title"
            :rules="field.rules"
            :validation-label="field.named"
          >
            <FlotoValueInput
              v-model="values[field.id]"
              :input-type="field.inputType"
              :module-name="field.module"
              :options="options(field)"
              :disabled="disabled"
              :as-input="true"
              status="published"
              class="w-full"
              searchable
            />
          </FlotoFormItem>

          <FlotoFormItem
            v-else-if="field.kind === 'boolean'"
            v-model="values[field.id]"
            :label="field.title"
            :rules="field.rules"
            :validation-label="field.named"
          >
            <FlotoCheckbox v-model="values[field.id]" :disabled="disabled">{{
              field.description
            }}</FlotoCheckbox>
          </FlotoFormItem>

          <FlotoFormItem
            v-else
            v-model="values[field.id]"
            :label="field.title"
            :rules="field.rules"
            :validation-label="field.named"
            :placeholder="field.description"
            :type="field.inputType"
            :rows="3"
            :disabled="disabled"
          />
        </template>
      </div>

      <template #submit>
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
            <MButton
              class="!mr-2"
              variant="default"
              :disabled="disabled"
              @click="rejecting = false"
              >{{ t('cancel') }}</MButton
            >
            <MButton :disabled="disabled" @click="reject">{{ t('decline') }}</MButton>
          </template>
          <template v-else>
            <MButton class="!mr-2" variant="default" :disabled="disabled" @click="rejecting = true">
              {{ t('decline') }}
            </MButton>
            <MButton type="submit" variant="primary" :disabled="disabled">{{
              t('submit')
            }}</MButton>
          </template>
        </div>
      </template>
    </FlotoForm>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import { getDependentValuesApi } from '@modules/form/form-api'
import { useElicitationDataFetcher } from '../../composables/useElicitationDataFetcher'
import { toolQuestion } from '@data/ai-chat'
import { fieldLabel } from '../../types'

defineOptions({
  name: 'ToolQuestionStep',
})

const props = defineProps({
  requirement: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['answer'])

const OTHER = '__other__'
const SHOWN_AS_RADIOS = 5

const { t } = useI18n()
const dataFetcher = useElicitationDataFetcher()
const values = reactive({})
const other = reactive({})
const trees = reactive({})
const loading = ref(true)
const rejecting = ref(false)
const note = ref('')

const requests = computed(() =>
  Object.entries(toolQuestion(props.requirement)?.inputRequests || {}).map(([key, request]) => {
    const schema = request.params?.requestedSchema || {}
    return {
      key,
      message: request.params?.message || key,
      schema,
      fields: Object.entries(schema.properties || {}).map(([name, property]) =>
        describe(key, name, property, (schema.required || []).includes(name))
      ),
    }
  })
)

function choices(property) {
  if (property.enum) return property.enum.map((value) => ({ label: String(value), value }))
  const titled = property.oneOf || property.anyOf
  return titled
    ? titled.map((item) => ({ label: item.title || String(item.const), value: item.const }))
    : null
}

function describe(key, name, property, required) {
  const field = {
    id: `${key}\n${name}`,
    name,
    title: name === 'value' ? '' : property.title || fieldLabel(name),
    named: property.title || fieldLabel(name),
    description: property.description,
    rules: required ? 'required' : '',
    module: property['x-module'],
    fieldId: Number(property['x-fieldId']) || null,
    format: property.format,
    default: property.default,
  }
  const propKey = property['x-propKey']
  const options = property.type === 'array' ? choices(property.items || {}) : choices(property)
  if (propKey) {
    field.inputType = propKey === 'dependent_value' ? 'dependent' : propKey
    field.matches = property['x-matchedValues'] || []
    field.kind = field.matches.length ? 'matches' : 'picker'
  } else if (property.type === 'array') {
    Object.assign(field, { kind: 'picker', inputType: 'multiSelectDropdown', options })
  } else if (options) {
    const few = options.length <= SHOWN_AS_RADIOS
    Object.assign(field, { kind: few ? 'radios' : 'picker', inputType: 'dropdown', options })
  } else if (property.type === 'boolean') {
    field.kind = 'boolean'
  } else if (property.format === 'date' || property.format === 'date-time') {
    Object.assign(field, {
      kind: 'picker',
      inputType: property.format === 'date' ? 'date' : 'dateTime',
    })
  } else {
    field.kind = 'text'
    if (property['x-widget'] === 'textarea') field.inputType = 'textarea'
    else if (['number', 'integer'].includes(property.type)) {
      field.inputType = 'number'
      field.rules = [field.rules, 'numeric'].filter(Boolean).join('|')
    } else if (property.format === 'email')
      field.rules = [field.rules, 'email'].filter(Boolean).join('|')
    else if (property.format === 'uri') field.rules = [field.rules, 'url'].filter(Boolean).join('|')
  }
  return field
}

function options(field) {
  return field.inputType === 'dependent' ? trees[field.fieldId] || [] : field.options
}

function pick(field, value) {
  other[field.id] = value === OTHER
  values[field.id] = value === OTHER ? null : value
}

function sent(field) {
  const value = values[field.id]
  if (value == null || value === '') return undefined
  if (field.format === 'date') return moment(value).format('YYYY-MM-DD')
  if (field.format === 'date-time') return moment(value).toISOString()
  return field.inputType === 'number' ? Number(value) : value
}

async function load() {
  const fields = requests.value.flatMap((request) => request.fields)
  for (const field of fields) {
    values[field.id] = field.matches?.length
      ? field.matches[0].id
      : (field.default ?? (field.kind === 'boolean' ? false : null))
  }
  try {
    await Promise.all([
      ...requests.value.map((request) => dataFetcher.fetchForSchema(request.schema)),
      ...fields
        .filter((field) => field.inputType === 'dependent' && field.fieldId)
        .map(async (field) => {
          trees[field.fieldId] = (await getDependentValuesApi(field.fieldId)) || []
        }),
    ])
  } catch {
    // a picker whose list did not load shows empty; the user can still reject the call
  } finally {
    loading.value = false
  }
}

function submit() {
  emit('answer', {
    id: props.requirement.id,
    confirmed: true,
    input_responses: Object.fromEntries(
      requests.value.map((request) => [
        request.key,
        {
          action: 'accept',
          content: Object.fromEntries(
            request.fields
              .map((field) => [field.name, sent(field)])
              .filter(([, value]) => value !== undefined)
          ),
        },
      ])
    ),
  })
}

function reject() {
  emit('answer', {
    id: props.requirement.id,
    confirmed: false,
    note: note.value.trim() || undefined,
  })
}

load()
</script>
