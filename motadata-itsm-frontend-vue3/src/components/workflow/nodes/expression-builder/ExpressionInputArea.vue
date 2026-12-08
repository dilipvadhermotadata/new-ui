<template>
  <div class="expression-input-area">
    <div v-if="mode === 'test'" class="expr-test">
      <!-- Reference Value: per-variable test inputs (purple labels) -->
      <div v-if="expressionContext.extractedVariables.length > 0" class="expr-test__section">
        <p class="expr-test__heading">{{ __t('reference_value') }}</p>
        <div
          v-for="variable in expressionContext.extractedVariables"
          :key="variable"
          class="expr-refval"
        >
          <span class="expr-refval__label">{{ cleanLabel(variable) }}</span>
          <FlotoValueInput
            v-model="expressionContext.testVariables[variable]"
            :hide-current-date="true"
            use-new-tags-input
            :input-type="getVariableInputType(variable)"
            :value-type="getVariableValueType(variable)"
            class="expr-refval__input"
            :placeholder="t('enter_test_value')"
          />
        </div>
      </div>

      <!-- Test Expression: run + result -->
      <div class="expr-test__section">
        <div class="expr-test__run-head">
          <div>
            <p class="expr-test__heading">{{ t('test_expression') }}</p>
            <p class="expr-test__sub">
              {{ t('provide_test_values_to_validate_your_expression') }}
            </p>
          </div>
          <MButton
            class="floto-btn floto-btn-primary !flex !items-center"
            :disabled="!expressionContext.backendExpression || hasProblem"
            :loading="expressionContext.isTestingExpression || expressionContext.isValidating"
            @click="expressionContext.testExpression"
          >
            <MIcon name="play" class="!mr-0" size="md" />
            {{ t('run') }}
          </MButton>
        </div>

        <div v-if="expressionContext.testResult" class="expr-result">
          <div v-if="expressionContext.testResult.success" class="expr-result__box is-valid">
            <MIcon name="check-circle" class="expr-result__icon" />
            <div>
              <div class="expr-result__title">{{ t('valid_expression') }}</div>
              <div class="expr-result__value">
                {{ t('result') }}: {{ expressionContext.testResult.result }}
              </div>
            </div>
          </div>
          <div v-else class="expr-result__box is-invalid">
            <MIcon name="exclamation-triangle" class="expr-result__icon" />
            <div>
              <div class="expr-result__title">{{ t('invalid_expression') }}</div>
              <div class="expr-result__value">
                {{ t('result') }}: {{ getCleanErrorMessage(expressionContext.testResult.error) }}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, inject } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ExpressionInputArea' })

defineProps({
  mode: { type: String, default: 'build' },
})

const { t, __t } = useI18n()

const expressionContext = inject('expressionContext')

const hasProblem = computed(() => Boolean(expressionContext.problems?.length))

function getCleanErrorMessage(error) {
  if (typeof error === 'string') {
    return error
  }
  if (error && error.message) {
    return error.message
  }
  if (error && typeof error === 'object') {
    return JSON.stringify(error)
  }
  return t('invalid_expression')
}

function cleanLabel(variable) {
  return String(variable).replace(/[{}]/g, '')
}

function getVariableInputType(variable) {
  const varMetadata = expressionContext.getVariableMetadata(variable)
  return expressionContext.getInputTypeFromValueType(varMetadata?.valueType) || 'text'
}

function getVariableValueType(variable) {
  const varMetadata = expressionContext.getVariableMetadata(variable)
  return varMetadata?.valueType || expressionContext.getVariableType(variable) || 'string'
}
</script>

<!-- Renders inside the teleported popup, so styles are NOT scoped; all rules are
     nested under the single `.expression-input-area` root so nothing leaks. -->
<style lang="less" src="./ExpressionInputArea.less"></style>
