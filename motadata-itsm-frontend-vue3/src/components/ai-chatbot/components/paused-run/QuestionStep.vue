<template>
  <div ref="root" class="outline-none" tabindex="0" data-test="ask-user" @keydown="onKey">
    <template v-if="question">
      <div class="flex items-start gap-2 mb-2">
        <div class="flex-1 min-w-0 text-[13px] font-semibold break-words">
          {{ question.question }}
        </div>
        <MIcon
          name="times"
          :class="disabled ? 'opacity-30' : 'cursor-pointer text-neutral-light'"
          :title="t('skip')"
          @click="!disabled && skip()"
        />
      </div>

      <MCheckboxGroup
        v-if="question.multi_select"
        :model-value="picked(question)"
        class="!flex !flex-col [&_.ant-radio]:!self-start [&_.ant-radio]:!mt-[3px] [&_.ant-checkbox]:!self-start [&_.ant-checkbox]:!mt-[3px]"
        :disabled="disabled"
        @update:model-value="(values) => setPicked(question, values)"
      >
        <MCheckbox
          v-for="option in question.options || []"
          :key="option.label"
          :value="option.label"
          class="!mb-1 !ml-0 !flex !items-start"
        >
          <span class="block text-[13px] text-regular">{{ option.label }}</span>
          <span v-if="option.description" class="block text-[12px] text-neutral-light">{{
            option.description
          }}</span>
        </MCheckbox>
        <MCheckbox :value="OTHER" class="!mb-1 !ml-0 !flex !items-start"
          ><span class="text-[13px]">{{ t('other') }}</span></MCheckbox
        >
      </MCheckboxGroup>

      <MRadioGroup
        v-else
        :model-value="picked(question)[0]"
        class="!flex !flex-col [&_.ant-radio]:!self-start [&_.ant-radio]:!mt-[3px] [&_.ant-checkbox]:!self-start [&_.ant-checkbox]:!mt-[3px]"
        :disabled="disabled"
        @update:model-value="(value) => setPicked(question, [value])"
      >
        <MRadio
          v-for="option in question.options || []"
          :key="option.label"
          :value="option.label"
          class="!mb-1 !flex !items-start"
        >
          <span class="block text-[13px] text-regular">{{ option.label }}</span>
          <span v-if="option.description" class="block text-[12px] text-neutral-light">{{
            option.description
          }}</span>
        </MRadio>
        <MRadio :value="OTHER" class="!mb-1 !flex !items-start"
          ><span class="text-[13px]">{{ t('other') }}</span></MRadio
        >
      </MRadioGroup>

      <MInput
        v-if="writing[question.question]"
        v-model="own[question.question]"
        auto-focus
        :placeholder="t('type_your_own_answer')"
        :disabled="disabled"
        class="mt-1"
        @keydown.enter.stop.prevent="last ? trySubmit() : next()"
      />
    </template>

    <MAlert v-if="warned && !complete" type="warning" banner :closable="false" class="!mt-3">
      {{ t('unanswered') }}:
      <a
        v-for="(item, index) in unanswered"
        :key="item.question"
        class="ml-1"
        @click="at = questions.indexOf(item)"
      >
        {{ questions.indexOf(item) + 1 }}<span v-if="index < unanswered.length - 1">,</span>
      </a>
      <span class="ml-1">— {{ t('submit_again_to_skip') }}</span>
    </MAlert>

    <div class="flex items-center mt-3 gap-2">
      <span v-if="questions.length > 1" class="text-neutral-light">
        {{ t('step_count', { current: at + 1, total: questions.length }) }}
      </span>
      <span class="flex-1" />
      <MButton
        v-if="at > 0"
        variant="default"
        class="!inline-flex !items-center"
        :disabled="disabled"
        @click="go(-1)"
      >
        <!-- One span, so Ant's 8px `.anticon + span` margin never applies; its `> span` display needs the `!`. -->
        <span class="!inline-flex items-center gap-1"
          ><MIcon name="chevron-left" />{{ t('back') }}</span
        >
      </MButton>
      <MButton
        v-if="!last"
        variant="default"
        :disabled="disabled || !answered(question)"
        @click="next"
      >
        {{ t('next') }}
      </MButton>
      <MButton
        variant="primary"
        :disabled="disabled || !questions.some(answered)"
        @click="trySubmit"
      >
        {{ t('submit') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { keyEvents } from '@utils/keyevents'

defineOptions({
  name: 'QuestionStep',
})

const props = defineProps({
  requirement: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['answer'])

const OTHER = '__other__'
const { t } = useI18n()
const root = ref(null)
// At most 4 questions, as the ask_user tool tells the model; agno does not enforce it.
const questions = computed(() =>
  (props.requirement.tool_execution?.user_feedback_schema || []).slice(0, 4)
)
const chosen = reactive({})
const own = reactive({})
const writing = reactive({})
// One question per slide, the same for one question and for several.
const at = ref(0)
const question = computed(() => questions.value[at.value])
const last = computed(() => at.value >= questions.value.length - 1)

function picked(item) {
  return [...(chosen[item.question] || []), ...(writing[item.question] ? [OTHER] : [])]
}

function setPicked(item, values) {
  const own = values.includes(OTHER)
  if (own && !writing[item.question]) return writeOwn(item)
  writing[item.question] = item.multi_select && own
  chosen[item.question] = values.filter((value) => value !== OTHER)
}

// A number key picks the same way a click does.
function choose(item, label) {
  const current = chosen[item.question] || []
  const toggled = current.includes(label) ? current.filter((x) => x !== label) : [...current, label]
  setPicked(
    item,
    item.multi_select ? [...toggled, ...(writing[item.question] ? [OTHER] : [])] : [label]
  )
}

function writeOwn(item) {
  writing[item.question] = item.multi_select ? !writing[item.question] : true
  if (!item.multi_select) chosen[item.question] = []
}

function selectionsFor(item) {
  const typed = writing[item.question] ? own[item.question]?.trim() : ''
  return [...(chosen[item.question] || []), ...(typed ? [typed] : [])]
}

function answered(item) {
  return Boolean(item) && selectionsFor(item).length > 0
}

const complete = computed(() => questions.value.every(answered))
const unanswered = computed(() => questions.value.filter((item) => !answered(item)))
// Submit is always there; with questions left open the first click names them, a second sends what is answered.
const warned = ref(false)

function trySubmit() {
  if (complete.value || warned.value) return submit()
  warned.value = true
}

// Moves on only; submitting always takes a click on Submit.
function next() {
  if (last.value) return
  if (answered(question.value)) at.value += 1
  root.value?.focus()
}

function go(step) {
  at.value = Math.min(Math.max(at.value + step, 0), questions.value.length - 1)
  root.value?.focus()
}

function onKey(event) {
  // a focused button handles its own Enter; the Other box takes text, not choices
  if (props.disabled || event.target.type === 'text' || event.target.closest?.('button')) return
  const item = question.value
  const number = Number(event.key)
  if (item && number >= 1) {
    const options = item.options || []
    if (number <= options.length) choose(item, options[number - 1].label)
    else if (number === options.length + 1) writeOwn(item)
  } else if (event.key === keyEvents.ENTER) {
    if (last.value) trySubmit()
    else next()
  } else if (event.key === keyEvents.ARROW_RIGHT) {
    go(1)
  } else if (event.key === keyEvents.ARROW_LEFT) {
    go(-1)
  } else {
    return
  }
  event.preventDefault()
}

// The same empty answer a new message gives (tool_confirmation.reject_left_behind): the agent reads it as skipped.
function skip() {
  emit('answer', {
    id: props.requirement.id,
    selections: Object.fromEntries(questions.value.map((item) => [item.question, []])),
  })
}

function submit() {
  emit('answer', {
    id: props.requirement.id,
    selections: Object.fromEntries(
      questions.value.map((item) => [item.question, selectionsFor(item)])
    ),
  })
}

onMounted(() => root.value?.focus())
</script>
