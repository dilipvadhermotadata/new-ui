<template>
  <FlotoForm ref="form" @submit="handleSave">
    <template v-slot="slotData">
      <FlotoDrawer
        ref="drawer"
        :open="props.open"
        :width="width"
        v-bind="attrs"
        @show="$emit('show')"
        @hide="handleCancel"
      >
        <template v-slot:trigger="triggerSlotData">
          <slot name="trigger" v-bind="triggerSlotData" />
        </template>
        <template v-slot:title>
          <slot name="header"></slot>
        </template>
        <template v-if="slots.subtitle" v-slot:subtitle>
          <slot name="subtitle"></slot>
        </template>
        <slot :submit="submit" />
        <template v-if="slots.actions" v-slot:actions="{ hide: hideDrawer }">
          <slot name="actions" v-bind="slotData" :hide="hideDrawer" :submit="submit"></slot>
        </template>
      </FlotoDrawer>
    </template>
    <template v-slot:submit>
      <span />
    </template>
  </FlotoForm>
</template>

<script setup>
import {
  ref,
  defineProps,
  defineExpose,
  defineEmits,
  watch,
  onMounted,
  useAttrs,
  useSlots,
  nextTick,
} from 'vue'

defineOptions({
  name: 'FlotoDrawerForm',
})

// props
const props = defineProps({
  open: { type: Boolean, default: false },
  width: { type: [String, Number], default: undefined },
})

//refs
const drawer = ref(null)
const form = ref(null)
const isMounted = ref(false)

//emits
const emit = defineEmits(['submit', 'cancel', 'show'])

//attrs
const attrs = useAttrs()
const slots = useSlots()

//watch
watch(
  () => props.open,
  async (newValue) => {
    await nextTick()
    if (!isMounted.value || !drawer.value) {
      return
    }
    if (newValue) {
      drawer.value.show()
    } else {
      drawer.value.hide()
    }
  },
  { immediate: true }
)

//mounted
onMounted(() => {
  isMounted.value = true
  if (props.open) {
    nextTick(() => {
      if (drawer.value) {
        drawer.value.show()
      }
    })
  }
})

//methods
const submit = () => {
  form.value.submit()
}

// Validate the inner form WITHOUT submitting/committing — lets callers gate an
// action (e.g. opening the next-node picker) on the same validation the Save
// button runs. Returns the VeeValidate result ({ valid, errors } or boolean).
const validate = () => form.value?.validate?.()

const handleSave = () => {
  emit('submit')
}

const handleCancel = () => {
  emit('cancel')
}

const hide = () => {
  drawer.value.hide()
}

const show = () => {
  drawer.value.show()
}

//defineExpose
defineExpose({
  submit,
  validate,
  hide,
  show,
})
</script>
