<template>
  <div
    class="border bordered rounded-lg bg-[var(--nav-panel-bg)] overflow-hidden"
  >
    <!-- Header -->
    <div
      class="flex items-center gap-2 px-4 py-2.5 bg-neutral-lightest border-b bordered"
    >
      <MIcon name="comment-dots" size="md" class="text-primary" />
      <span
        class="text-[13px] font-medium text-regular flex-1"
        >{{ t("input_required") }}</span
      >
      <span
        v-if="timeRemaining"
        class="flex items-center gap-1 text-[11px]"
        :class="
          isExpired
            ? 'text-error'
            : 'text-neutral-darker'
        "
      >
        <MIcon name="clock" size="xs" />
        {{ timeRemaining }}
      </span>
    </div>

    <!-- Message -->
    <div
      class="px-4 py-3 text-[13px] leading-relaxed text-regular"
    >
      {{ request?.message }}
    </div>

    <!-- Loading -->
    <div
      v-if="isLoadingData"
      class="flex items-center justify-center gap-2 py-5 text-[13px] text-neutral-darker"
    >
      <span class="loading-spinner" />
      <span>{{ t("loading") }}</span>
    </div>

    <!-- Form -->
    <FlotoForm
      v-else-if="hasSchema"
      ref="formRef"
      layout="vertical"
      :show-notification="false"
      class="px-4 pb-4"
      @submit="handleAccept"
    >
      <div
        v-for="field in schemaFields"
        :key="field.name"
        class="mb-3 last:mb-0"
      >
        <!-- Const value -->
        <div v-if="field.const !== undefined">
          <label
            class="block text-xs font-medium text-[var(--neutral-dark)] mb-1"
            >{{ field.title }}</label
          >
          <div
            class="text-[13px] text-regular px-2.5 py-2 bg-neutral-lightest border border-[var(--neutral-lighter)] rounded"
          >
            {{ field.const }}
          </div>
        </div>

        <!-- Matched Values (C5 Progressive Disclosure) -->
        <div v-else-if="field.xModule && field.xPropKey && field.matchedValues?.length">
          <!-- Radio list of matched values -->
          <MRadioGroup
            :model-value="getMatchedRadioValue(field.name)"
            class="!flex !flex-col !gap-0"
            @update:model-value="(val) => handleMatchedRadioChange(field.name, val)"
          >
            <div class="border bordered rounded-lg overflow-hidden text-xs">
              <div
                v-for="(match, idx) in field.matchedValues"
                :key="match.id"
                class="px-2.5 py-1.5 cursor-pointer transition-colors"
                :class="[
                  formData[field.name] === match.id && !noneOfTheseSelected[field.name]
                    ? 'bg-primary-faded'
                    : 'hover:bg-neutral-lightest',
                  idx < field.matchedValues.length - 1 ? 'border-b bordered' : ''
                ]"
              >
                <MRadio :value="match.id" class="!text-[12px]">
                  {{ match.label }}
                </MRadio>
              </div>
              <!-- Separator -->
              <div class="border-t border-dashed bordered" />
              <!-- None of these -->
              <div
                class="px-2.5 py-1.5 cursor-pointer transition-colors"
                :class="noneOfTheseSelected[field.name] ? 'bg-primary-faded' : 'hover:bg-neutral-lightest'"
              >
                <MRadio :value="NONE_SENTINEL" class="!text-[12px]">
                  <span class="text-neutral-darker italic">{{ t('none_of_these') }}</span>
                </MRadio>
              </div>
            </div>
          </MRadioGroup>
          <!-- Full dropdown (revealed when "None of these" selected) -->
          <div
            v-if="noneOfTheseSelected[field.name]"
            class="mt-1.5"
          >
            <FlotoFormItem
              v-model="formData[field.name]"
              class="w-full mb-0"
              :rules="field.required ? 'required' : ''"
            >
              <FlotoValueInput
                v-model="formData[field.name]"
                :input-type="field.inputType"
                :module-name="field.xModule"
                :options="getFieldOptions(field)"
                :disabled="isFieldDisabled(field)"
                :as-input="true"
                status="published"
                class="w-full"
                searchable
              />
            </FlotoFormItem>
          </div>
        </div>

        <!-- FlotoValueInput (no matched values - fallback to full dropdown) -->
        <FlotoFormItem
          v-else-if="field.xModule && field.xPropKey"
          v-model="formData[field.name]"
          :label="field.title"
          class="w-full"
          :rules="field.required ? 'required' : ''"
        >
          <FlotoValueInput
            v-model="formData[field.name]"
            :input-type="field.inputType"
            :module-name="field.xModule"
            :options="getFieldOptions(field)"
            :disabled="isFieldDisabled(field)"
            :as-input="true"
            status="published"
            class="w-full"
            searchable
          />
        </FlotoFormItem>

        <!-- Select (Enum) -->
        <FlotoFormItem
          v-else-if="field.enum"
          v-model="formData[field.name]"
          :label="field.title"
          :rules="field.required ? 'required' : ''"
        >
          <FlotoDropdownPicker
            v-model="formData[field.name]"
            :options="field.enumOptions"
            :placeholder="
              field.description || t('select_field', { field: field.title })
            "
            as-input
            size="small"
          />
        </FlotoFormItem>

        <!-- Boolean -->
        <FlotoFormItem
          v-else-if="field.type === 'boolean'"
          v-model="formData[field.name]"
          :label="field.title"
          :rules="field.required ? 'required' : ''"
        >
          <FlotoCheckbox v-model="formData[field.name]">{{
            field.description
          }}</FlotoCheckbox>
        </FlotoFormItem>

        <!-- Textarea -->
        <FlotoFormItem
          v-else-if="field.type === 'textarea'"
          v-model="formData[field.name]"
          :label="field.title"
          :rules="field.required ? 'required' : ''"
          :placeholder="field.description"
          type="textarea"
          :rows="3"
        />

        <!-- Text Input -->
        <FlotoFormItem
          v-else
          v-model="formData[field.name]"
          :label="field.title"
          :rules="field.required ? 'required' : ''"
          :placeholder="field.description"
        />
      </div>

      <template #submit>
        <div
          class="flex gap-2 justify-end pt-3 mt-2 border-t border-[var(--neutral-lighter)]"
        >
          <MButton
            size="small"
            @click="handleDecline"
            :disabled="isSubmitting || isResponded"
            >{{ t("decline") }}</MButton
          >
          <MButton
            size="small"
            @click="handleCancel"
            :disabled="isSubmitting || isResponded"
            >{{ t("cancel") }}</MButton
          >
          <MButton
            type="submit"
            variant="primary"
            size="small"
            :disabled="isResponded || isSubmitting"
            >{{ t("accept") }}</MButton
          >
        </div>
      </template>
    </FlotoForm>

    <!-- No Schema -->
    <div
      v-else
      class="py-4 px-3.5 text-[13px] text-[var(--neutral-regular)] text-center"
    >
      {{ t("confirm_action") }}
    </div>

    <!-- Responded -->
    <div
      v-if="isResponded"
      class="flex items-center gap-1.5 py-2.5 px-3.5 text-xs text-[var(--success-color)] bg-[color-mix(in_srgb,var(--success-color)_8%,transparent)] border-t border-[var(--neutral-lighter)]"
    >
      <MIcon name="check-circle" size="xs" />
      {{ t("response_sent") }}
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onUnmounted } from "vue";
import { useAiChat } from "../../composables/useAiChat";
import { useElicitationDataFetcher } from "../../composables/useElicitationDataFetcher";
import { useI18n } from "@/composables/useI18n";
import moment from "moment";
import { getDependentValuesApi } from "@modules/form/form-api";

defineOptions({
  name: "ElicitationMessage",
});

const props = defineProps({
  request: {
    type: Object,
    required: true,
  },
});

const { t } = useI18n();

const aiChat = useAiChat();
const dataFetcher = useElicitationDataFetcher();

// Refs
const formRef = ref(null);
const formData = ref({});
const isSubmitting = ref(false);
const isLoadingData = ref(false);
const timeRemaining = ref(null);
let timeInterval = null;

// Computed
// Derive responded state from the central elicitation store so external
// dismiss flows (e.g. Stop button -> dismissAllElicitations) hide the form
// without needing to send any WS response.
const isResponded = computed(() => {
  const history = aiChat.webSocket?.elicitationHistory?.value;
  if (!history) return false;
  const item = history.find((e) => e.id === props.request?.id);
  return !!item && item.status !== "pending";
});

const isExpired = computed(() => timeRemaining.value === t("expired"));

const hasSchema = computed(() => {
  const schema = props.request?.schema;
  return (
    schema && schema.properties && Object.keys(schema.properties).length > 0
  );
});

// Track "None of these" selection per field
const NONE_SENTINEL = "__none__";
const noneOfTheseSelected = ref({});

const schemaFields = computed(() => {
  const schema = props.request?.schema;
  if (!schema?.properties) return [];

  const required = schema.required || [];

  return Object.entries(schema.properties).map(([name, field]) => ({
    name,
    type: field['x-widget'] || field.type,
    title:
      field.title ||
      name.charAt(0).toUpperCase() + name.slice(1).replace(/_/g, " "),
    description: field.description,
    enum: field.enum,
    enumOptions: field.enum?.map((opt) => ({ label: opt, value: opt })) || [],
    const: field.const,
    default: field.default ?? field.const,
    required: required.includes(name),
    // x-module and x-propKey properties for FlotoValueInput
    xModule: field["x-module"],
    xPropKey: field["x-propKey"],
    xFieldId: field["x-fieldId"],
    // dependent_value is rendered via FlotoValueInput's "dependent" input type
    inputType:
      field["x-propKey"] === "dependent_value"
        ? "dependent"
        : field["x-propKey"],
    // Matched values from fuzzy search results (sorted by score desc)
    matchedValues: field["x-matchedValues"] || null,
  }));
});

// Tree options for a dependent_value field; reads from the reactive cache.
function getFieldOptions(field) {
  if (field.xPropKey !== "dependent_value") return undefined;
  return dependentOptionsByFieldId.value[field.xFieldId] || [];
}

// Disable dependent_value input until its tree is loaded.
function isFieldDisabled(field) {
  return (
    field.xPropKey === "dependent_value" &&
    !dependentOptionsByFieldId.value[field.xFieldId]
  );
}

/**
 * Get the current radio value for a matched-values field
 */
function getMatchedRadioValue(fieldName) {
  if (noneOfTheseSelected.value[fieldName]) return NONE_SENTINEL;
  return formData.value[fieldName];
}

/**
 * Handle radio change for a matched-values field
 */
function handleMatchedRadioChange(fieldName, value) {
  if (value === NONE_SENTINEL) {
    noneOfTheseSelected.value[fieldName] = true;
    formData.value[fieldName] = null;
  } else {
    noneOfTheseSelected.value[fieldName] = false;
    formData.value[fieldName] = value;
  }
}

// Cache of dependent-value tree options keyed by fieldId
const dependentOptionsByFieldId = ref({})

async function ensureDependentOptions(fieldId) {
  if (!fieldId || fieldId <= 0 || dependentOptionsByFieldId.value[fieldId]) return
  try {
    const tree = await getDependentValuesApi(fieldId)
    dependentOptionsByFieldId.value = {
      ...dependentOptionsByFieldId.value,
      [fieldId]: tree || [],
    }
  } catch {
    dependentOptionsByFieldId.value = {
      ...dependentOptionsByFieldId.value,
      [fieldId]: [],
    }
  }
}

// Initialize form data and fetch required data when request changes
watch(
  () => props.request,
  async (request) => {
    if (request?.schema?.properties) {
      // Check if we need to fetch data for any fields
      const hasValueInputFields = Object.values(request.schema.properties).some(
        (field) => field["x-module"] && field["x-propKey"]
      );

      // Collect dependent-value fieldIds that need an API fetch
      const dependentFieldIds = Object.values(request.schema.properties)
        .filter(
          (f) =>
            f["x-propKey"] === "dependent_value" && Number(f["x-fieldId"]) > 0,
        )
        .map((f) => Number(f["x-fieldId"]));

      if (hasValueInputFields || dependentFieldIds.length > 0) {
        isLoadingData.value = true;
        try {
          // Fetch required data for value input fields and dependent-value trees in parallel
          await Promise.all([
            dataFetcher.fetchForSchema(request.schema),
            ...dependentFieldIds.map((fid) => ensureDependentOptions(fid)),
          ]);
        } catch {
          // Error fetching data
        } finally {
          isLoadingData.value = false;
        }
      }

      // Initialize form data
      const initialData = {};
      const initialNoneOfThese = {};
      Object.entries(request.schema.properties).forEach(([name, field]) => {
        const matchedValues = field["x-matchedValues"];
        if (matchedValues?.length) {
          // Pre-select the top match (highest score, first in array)
          initialData[name] = matchedValues[0].id;
          initialNoneOfThese[name] = false;
        } else {
          // Use const value if present, otherwise use default
          initialData[name] =
            field.const ??
            field.default ??
            (field.type === "boolean" ? false : null);
        }
      });
      formData.value = initialData;
      noneOfTheseSelected.value = initialNoneOfThese;
    } else {
      formData.value = {};
    }

    // Start timeout timer
    startTimeoutTimer();
  },
  { immediate: true }
);

// Timer functions
function startTimeoutTimer() {
  stopTimeoutTimer();

  if (!props.request?.timeoutAt) {
    timeRemaining.value = null;
    return;
  }

  const updateTime = () => {
    const now = moment();
    const timeout = moment(props.request.timeoutAt);
    const diff = timeout.valueOf() - now.valueOf();

    // If 1 second or less is remaining, auto-cancel
    if (diff <= 2000) {
      // Only auto-cancel if not already responded
      if (!isResponded.value) {
        handleCancel();
      }
    } else {
      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      timeRemaining.value = `${minutes}:${seconds.toString().padStart(2, "0")}`;
    }
  };

  updateTime();
  timeInterval = setInterval(updateTime, 1000);
}

function stopTimeoutTimer() {
  if (timeInterval) {
    clearInterval(timeInterval);
    timeInterval = null;
  }
}

// Handlers
// isResponded is now computed from the elicitation store, so the
// accept/decline/cancel WS calls flip it implicitly via updateElicitationStatus.
async function handleAccept() {
  if (isResponded.value) return;

  isSubmitting.value = true;
  try {
    aiChat.webSocket?.acceptElicitation?.(formData.value);
  } finally {
    isSubmitting.value = false;
  }
}

function handleDecline() {
  if (isResponded.value) return;
  aiChat.webSocket?.declineElicitation?.();
}

function handleCancel() {
  if (isResponded.value) return;
  aiChat.webSocket?.cancelElicitation?.();
}

// Cleanup
onUnmounted(() => {
  stopTimeoutTimer();
});
</script>

<style scoped>
.loading-spinner {
  width: 14px;
  height: 14px;
  border: 2px solid var(--neutral-lighter);
  border-top-color: var(--primary);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
