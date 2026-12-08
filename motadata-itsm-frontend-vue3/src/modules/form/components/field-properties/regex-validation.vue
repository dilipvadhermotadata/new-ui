<template>
  <div data-testid="regex-validation-section">
    <MDivider />
    <MRow class="items-center">
      <MCol :size="8">
        <h6 class="mb-1">{{ t('validation') }}</h6>
        <small class="text-neutral-light">{{ description }}</small>
      </MCol>
      <MCol :size="4" class="text-right" data-testid="regex-validation-toggle">
        <span class="mr-2">{{ t('add_validation') }}</span>
        <MSwitch size="small" :checked="isEnabled" @change="handleToggle" />
      </MCol>
    </MRow>

    <template v-if="isEnabled">
      <MRow class="mt-3">
        <MCol :size="12" data-testid="regex-pattern-field">
          <!-- Hand-rolled because the preset link shares the label's row. `px-1` matches the
               4px padding `.ant-form-item` gives the Error Message label below;
               `page-secondary-text-color` + `text-sm` are what ant applies to a real label. -->
          <div class="flex items-baseline justify-between px-1">
            <!-- `required-form-item` renders the same raised asterisk as a required label. -->
            <span class="page-secondary-text-color required-form-item text-sm">
              {{ t('regex_pattern') }}
            </span>
            <!-- `@hide` only fires for a native close (click-outside); the trigger's own
                 `toggle` is programmatic and emits nothing, so the link resets too. -->
            <MPopover
              trigger="click"
              placement="bottomRight"
              overlay-class-name="picker-overlay regex-pattern-overlay"
              @hide="resetSearch"
            >
              <template #trigger="{ toggle }">
                <a
                  class="cursor-pointer text-[var(--page-link-color)]"
                  data-testid="regex-preset-trigger"
                  @click="togglePicker(toggle)"
                >
                  {{ t('most_commonly_used_patterns') }}
                </a>
              </template>
              <template #content="{ hide }">
                <div class="w-[520px]" data-testid="regex-preset-list">
                  <div class="border-b border-[var(--border-color)] px-1 pb-2">
                    <MInput v-model="patternSearch" :placeholder="t('search_patterns')" />
                  </div>
                  <!-- Only a 4px side gutter, so the highlight runs nearly edge to edge like a
                       dropdown's; the 12px inset to the text comes from the row itself.
                       `space-y-1` keeps a selected row and a hovered one below it from
                       merging into a single grey block. -->
                  <div class="max-h-[320px] space-y-1 overflow-y-auto p-1">
                    <!-- The tint sits on the wrapper because `button-transparent` forces its
                         own background, hover included. `--neutral-lightest` is the tint a
                         dropdown item takes, so the two lists highlight alike. -->
                    <div
                      v-for="p in filteredPatterns"
                      :key="p.key"
                      class="rounded hover:bg-[var(--neutral-lightest)]"
                      :class="{ 'bg-[var(--neutral-lightest)]': p.pattern === regexPattern }"
                    >
                      <MButton
                        variant="transparent"
                        block
                        :shadow="false"
                        class="!h-auto !px-3 !py-2.5 !text-left !whitespace-normal"
                        :data-pattern-key="p.key"
                        @click="selectPattern(p, hide)"
                      >
                        <!-- Explicit colour: the transparent variant paints the button itself
                             neutral-regular, which the name would otherwise inherit. -->
                        <div class="leading-snug">
                          <span class="font-medium text-neutral-dark">{{ patternName(p) }}</span>
                          <!-- Dropped to the label size so the name stays the row's anchor. -->
                          <span class="ml-1 text-sm text-neutral-light"
                            >({{ patternExample(p) }})</span
                          >
                        </div>
                        <div class="!mt-1 truncate font-mono text-sm text-[var(--page-link-color)]">
                          {{ p.pattern }}
                        </div>
                      </MButton>
                    </div>
                    <div v-if="!filteredPatterns.length" class="p-3 text-center text-neutral">
                      {{ t('no_pattern_matches') }}
                    </div>
                  </div>
                </div>
              </template>
            </MPopover>
          </div>
          <!-- A pattern that can backtrack catastrophically is rejected by the `safe_regex`
               rule rather than warned about, so the message arrives against this input and
               only once. -->
          <FlotoFormItem
            v-model="regexPattern"
            class="[&_input]:font-mono"
            :validation-label="t('regex_pattern')"
            :placeholder="t('regex_pattern_placeholder')"
            :rules="patternValidationRules"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12" data-testid="regex-error-message-field">
          <FlotoFormItem
            v-model="regexErrorMessage"
            :label="t('error_message')"
            :placeholder="t('error_message_placeholder')"
            :rules="errorMessageValidationRules"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <MButton
            v-if="!showTestPanel"
            id="open-test-validation-btn"
            variant="default"
            @click="showTestPanel = true"
          >
            <MIcon name="clipboard-check" class="mr-1" />
            {{ t('test_validation') }}
          </MButton>

          <div
            v-else
            class="p-3 border border-solid border-neutral-lighter rounded"
            data-testid="regex-test-panel"
          >
            <MRow class="items-center !mb-2">
              <MCol :size="6">
                <strong>{{ t('test_validation') }}</strong>
              </MCol>
              <MCol :size="6" class="text-right">
                <!-- Icon-only, so the tooltip carries the label on hover and `aria-label`
                     carries it for anyone not using a pointer. -->
                <MTooltip>
                  <template #trigger>
                    <MButton
                      id="close-test-validation-btn"
                      shape="circle"
                      variant="transparent"
                      :shadow="false"
                      :aria-label="t('close')"
                      @click="closeTest"
                    >
                      <MIcon name="times" />
                    </MButton>
                  </template>
                  {{ t('close') }}
                </MTooltip>
              </MCol>
            </MRow>
            <div class="flex items-center">
              <MInput
                id="test-sample-value"
                v-model="sampleValue"
                class="flex-1 mr-2"
                :placeholder="t('enter_sample_value')"
                @change="testResult = null"
                @enter-key="runTest"
              />
              <MButton class="ml-2" id="run-test-validation-btn" @click="runTest">
                {{ t('test') }}
              </MButton>
            </div>
            <div
              v-if="testResult"
              class="mt-2"
              data-testid="regex-test-verdict"
              :data-passed="String(testResult.passed)"
              :class="testResult.passed ? 'text-success' : 'text-error'"
            >
              <MIcon :name="testResult.passed ? 'check' : 'times'" class="mr-1" />
              <span>{{ testResult.message }}</span>
            </div>
          </div>
        </MCol>
      </MRow>
    </template>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  commonRegexPatterns,
  isRegexSafeToRun,
  MAX_REGEX_TESTED_LENGTH,
} from '@data/regex-patterns'

defineOptions({
  name: 'RegexValidation',
})

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const patternName = (p) => t(p.nameKey)
// vue-i18n reads a bare `@` in a message as the linked-message operator and throws while
// compiling it. An example is the one string a translator is likely to put an email in, and
// one throw here would otherwise empty the whole picker and break its search.
const patternExample = (p) => {
  try {
    return t(p.exampleKey)
  } catch (e) {
    return ''
  }
}

// Test Validation is a scratchpad — it never touches the field configuration (ACF_002 §5).
const showTestPanel = ref(false)
const patternSearch = ref('')
const sampleValue = ref('')
const testResult = ref(null)

const isEnabled = computed(() => Boolean(props.modelValue.regexValidationEnabled))

const description = computed(() =>
  isEnabled.value ? t('validation_regex_description') : t('validation_disabled_description')
)

// Matches on name, purpose and the raw pattern so an admin can search either the
// human label or a fragment of the regex itself.
const filteredPatterns = computed(() => {
  const term = patternSearch.value.trim().toLowerCase()
  if (!term) {
    return commonRegexPatterns
  }
  return commonRegexPatterns.filter((p) =>
    `${patternName(p)} ${patternExample(p)} ${p.pattern}`.toLowerCase().includes(term)
  )
})

const patternValidationRules = { required: true, compilable_regex: true, safe_regex: true }
const errorMessageValidationRules = { required: true, max: 255 }

const update = (changes) => {
  emit('update:modelValue', { ...props.modelValue, ...changes })
}

const regexPattern = computed({
  get: () => props.modelValue.regexPattern || '',
  set: (value) => {
    testResult.value = null
    update({ regexPattern: value })
  },
})

const regexErrorMessage = computed({
  get: () => props.modelValue.regexErrorMessage || '',
  set: (value) => update({ regexErrorMessage: value }),
})

// A term left behind would still be filtering the list the next time the picker opens.
const resetSearch = () => {
  patternSearch.value = ''
}

// MPopover emits nothing for a programmatic close, and the trigger's `toggle` is one, so
// the reset `@hide` does for a click-outside has to be repeated here.
const togglePicker = (toggle) => {
  resetSearch()
  toggle()
}

const selectPattern = (pattern, hide) => {
  regexPattern.value = pattern.pattern
  resetSearch()
  if (hide) {
    hide()
  }
}

// Turning the toggle off discards the pattern and message, so turning it back on starts from
// an empty configuration rather than resurrecting a rule the admin switched off.
const handleToggle = (checked) => {
  if (checked) {
    update({ regexValidationEnabled: true })
    return
  }
  testResult.value = null
  update({ regexValidationEnabled: false, regexPattern: null, regexErrorMessage: null })
}

const closeTest = () => {
  showTestPanel.value = false
  sampleValue.value = ''
  testResult.value = null
}

// The verdict is only ever pass or fail. A missing or uncompilable pattern is already
// reported against the pattern field itself, so repeating the reason here would show the
// admin the same problem twice.
const fail = () => {
  testResult.value = { passed: false, message: t('validation_failed') }
}

const runTest = () => {
  const pattern = props.modelValue.regexPattern
  if (!pattern) {
    fail()
    return
  }
  let re
  try {
    re = new RegExp(pattern)
  } catch (e) {
    fail()
    return
  }
  // A pattern already stored before `safe_regex` existed still reaches this panel when the
  // field is edited. Testing it would freeze the admin's own tab, so it is only reported.
  if (!isRegexSafeToRun(pattern)) {
    fail()
    return
  }
  if (sampleValue.value.length > MAX_REGEX_TESTED_LENGTH) {
    fail()
    return
  }
  if (re.test(sampleValue.value)) {
    testResult.value = { passed: true, message: t('validation_passed') }
    return
  }
  fail()
}
</script>
