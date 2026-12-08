<template>
  <div
    id="selector-combo-group"
    class="selector-combo-group !flex !items-stretch rounded overflow-hidden"
    :class="[valueOriginClass, { relative: pendingType && pendingType !== localType }]"
    :style="valueOriginStyle"
  >
    <!-- Committed value: the input shown reflects the COMMITTED origin only. It stays
         Direct until the user actually PICKS a Reference/Expression value — choosing the
         origin from the ƒx menu just opens its picker (see the pending host below); the
         input/tint switches only once a value is selected. -->
    <div
      ref="valueRef"
      class="selector-combo-value flex flex-1 items-center min-w-0"
      :class="valueOriginClass"
      @click="pendingType = null"
      @focusin="pendingType = null"
    >
      <slot v-if="localType === 'reference'" name="reference"> </slot>
      <slot v-else-if="localType === 'expression'" name="expression"> </slot>
      <slot v-else name="direct"> </slot>
    </div>

    <div v-if="pendingType && pendingType !== localType" ref="pendingRef" class="sc-pending-host">
      <slot v-if="pendingType === 'reference'" name="reference"> </slot>
      <slot v-else-if="pendingType === 'expression'" name="expression"> </slot>
      <slot v-else :name="pendingType"> </slot>
    </div>

    <!-- Clear (⊗): reverts a Reference/Expression value STRAIGHT back to a Direct input.
         Matches the base dropdown picker's clear — a plain small solid times-circle icon,
         not a chip/button. -->
    <MIcon
      v-if="localType !== 'direct'"
      type="fas"
      name="times-circle"
      size="sm"
      class="sc-clear-btn shrink-0 cursor-pointer"
      :aria-label="t('clear')"
      @click.stop="clearToDirect"
    />

    <!-- ƒx: opens a popover menu of the NON-direct origins (Reference / Expression,
         limited to `hidden-types`); picking one switches type AND opens its picker. -->
    <MDropdown v-if="fxMenuOptions.length" placement="bottomRight">
      <template #trigger>
        <MButton
          type="button"
          variant="transparent"
          :shadow="false"
          class="sc-fx-btn shrink-0"
          :aria-label="t('expression')"
        >
          <MIcon name="function-expression" size="md" />
        </MButton>
      </template>
      <template #menu>
        <MMenu class="p-1-5" :selectable="false">
          <MMenuItem v-for="opt in fxMenuOptions" :key="opt.value" @click="selectType(opt.value)">
            <MTooltip placement="left">
              <template #trigger>
                <div class="flex items-center justify-between w-full">
                  <span>{{ opt.label }}</span>
                  <MIcon v-if="localType === opt.value" name="check" class="ml-3 text-primary" />
                </div>
              </template>
              {{ opt.description }}
            </MTooltip>
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick, provide } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getColorFadeValue, colors } from '@/utils/color'
import { originOfValue as originOf } from '@components/workflow/nodes/helpers/origin-of-value'

defineOptions({ name: 'SelectorCombo' })

const { t, __t } = useI18n()

// Origin tint = the brand purple/orange faded to a low alpha. A translucent tint (not a
// solid pastel) sits correctly over BOTH the light and dark theme backgrounds — a fixed
// light colour read as a bright white block in dark mode.
const ORIGIN_TINT_COLOR = { reference: colors.purple, expression: 'var(--severity-major)' }
const ORIGIN_TINT_ALPHA = 0.1

const props = defineProps({
  modelValue: { type: [String, Number, Object], default: '' },
  valueOriginType: { type: String, default: 'direct' },
  hiddenTypes: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:modelValue', 'update:valueOriginType'])

const valueRef = ref(null)
const pendingRef = ref(null)
const localType = ref(props.valueOriginType || 'direct')
// Origin whose picker is open but whose value hasn't been chosen yet — kept SEPARATE from
// localType so the committed input/tint doesn't change until a value is actually selected.
const pendingType = ref(null)
const localValue = ref(props.modelValue)

provide(
  'selectorComboOrigin',
  computed(() => localType.value)
)

// Tint the value box by origin: reference = lavender/purple, expression = peach/orange.
const valueOriginClass = computed(() => ({
  'sc-value--reference': localType.value === 'reference',
  'sc-value--expression': localType.value === 'expression',
}))

// The whole value cell's tint background — a faded (translucent) brand colour so it reads
// correctly in both light and dark mode. Applied inline on the group (see template).
const valueOriginStyle = computed(() => {
  const base = ORIGIN_TINT_COLOR[localType.value]
  if (!base) return { background: 'var(--page-background-color)' }
  const faded = getColorFadeValue(base, ORIGIN_TINT_ALPHA)
  return { background: typeof faded === 'string' ? faded : faded.toRgbString() }
})

const typeOptions = computed(() => [
  { value: 'direct', label: t('direct') },
  { value: 'reference', label: t('reference'), description: __t('reference_origin_description') },
  {
    value: 'expression',
    label: t('expression'),
    description: __t('expression_origin_description'),
  },
])

const visibleTypeOptions = computed(() => {
  return typeOptions.value.filter((type) => props.hiddenTypes.indexOf(type.value) === -1)
})

// The ƒx menu lists only the NON-direct origins (respecting `hidden-types`). Direct is
// the default and is returned to via the Clear (⊗) button, not the menu. Hidden when
// there's nothing to switch to (Direct-only field).
const fxMenuOptions = computed(() =>
  visibleTypeOptions.value.filter((type) => type.value !== 'direct')
)

watch(
  () => props.valueOriginType,
  (val) => {
    localType.value = val
  }
)

watch(
  () => props.modelValue,
  (val) => {
    localValue.value = val
    // A value picked while a non-direct origin is pending commits that origin (+ its
    // tint). Shape-guarded so a later Direct edit can't commit a cancelled pending pick.
    if (pendingType.value && originOf(val) === pendingType.value) {
      localType.value = pendingType.value
      pendingType.value = null
    }
  }
)

watch(localType, (val) => {
  emit('update:valueOriginType', val)
})

watch(localValue, (val) => {
  emit('update:modelValue', val)
})

function selectType(val) {
  if (val === localType.value) {
    // Already the committed origin — just reopen its picker (in the visible value area).
    nextTick(() => openPicker(valueRef.value))
    return
  }
  // Open WITHOUT committing: the input stays as-is until a value is selected. Mount the
  // picker in the invisible host and open it; the modelValue watch commits on selection.
  pendingType.value = val
  nextTick(() => openPicker(pendingRef.value))
}

// Reset a Reference/Expression value back to an empty Direct input.
function clearToDirect() {
  localType.value = 'direct'
  pendingType.value = null
  localValue.value = ''
  emit('update:modelValue', '')
}

// Open the picker inside `host`. Both non-direct slots (ReferenceFieldSelector /
// ExpressionBuilder) expose their picker via a readonly MInput trigger with an @click
// handler — clicking it opens the popover. Poll across frames until the trigger has
// mounted (the expression builder is heavy and can render a frame late — a fixed delay
// raced its mount and intermittently missed), so the open is reliable.
function openPicker(host) {
  if (!host) return
  let tries = 0
  const attempt = () => {
    const trigger =
      host.querySelector(
        '.wf-ref-selector input, .expression-builder input, .expression-builder textarea'
      ) ||
      host.querySelector('.wf-ref-anchor') ||
      host.querySelector('input, textarea')
    if (trigger) {
      trigger.click()
    } else if (tries++ < 20) {
      requestAnimationFrame(attempt)
    }
  }
  requestAnimationFrame(attempt)
}
</script>

<style lang="less" src="./selector-combo.less"></style>
