<template>
  <div
    class="option inline-form"
    :data-dragging="isDragging"
    :class="{
      editing: editing,
      active: active || editing,
    }"
  >
    <div class="flex flex-1">
      <div v-if="!editing" class="option-text">
        {{ currentValue }}
      </div>
      <FlotoForm
        v-if="editing"
        :show-notification="false"
        layout="vertical"
        class="flex-grow !flex"
        @submit="update"
      >
        <div class="option-text">
          <FlotoFormItem
            ref="optionTextField"
            v-model="currentValue"
            auto-focus
            rules="required|max:255"
            :validation-label="t('option')"
            class="!flex-grow mb-0"
            style="padding-bottom: 0"
            :placeholder="t('option')"
          />
        </div>
        <template v-slot:submit="{ submit }">
          <div class="action-bar !flex items-center" style="height: 36px">
            <a
              :title="t('update')"
              href="javascript:;"
              class="mx-1 text-secondary-green font-semibold hover:text-secondary-green"
              @click="submit"
            >
              <MIcon name="check" size="lg" />
            </a>
            <a
              href="javascript:;"
              :title="t('cancel')"
              class="mx-1 text-secondary-red font-semibold hover:text-secondary-red"
              @click="cancelEdit"
            >
              <MIcon name="times" size="lg" />
            </a>
          </div>
        </template>
      </FlotoForm>
    </div>
    <div v-if="!editing" class="action-bar">
      <a href="javascript:;" class="text-neutral-light mx-2" @click="edit">
        <MIcon name="pencil" size="lg"></MIcon>
      </a>
      <FlotoDeleteBtn
        :message="
          t('confirm_remove_item', {
            item: t('option'),
          })
        "
        @trigger="active = true"
        @cancel="active = false"
        @confirm="remove"
      >
        <MIcon name="times-circle" size="lg"></MIcon>
      </FlotoDeleteBtn>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onBeforeMount } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'Option',
})

const props = defineProps({
  modelValue: {
    type: String,
    required: false,
    default: undefined,
  },
  isDragging: {
    type: Boolean,
    required: false,
    default: false,
  },
  checkDuplicate: {
    type: Function,
    required: true,
  },
  addMode: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue', 'remove', 'cancel'])

const { t } = useI18n()

const editing = ref(false)
const innerValue = ref('')
const active = ref(false)
const optionTextField = ref(null)

const currentValue = computed({
  get() {
    return innerValue.value
  },
  set(value) {
    innerValue.value = value
  },
})

watch(
  () => props.modelValue,
  (newValue) => {
    innerValue.value = newValue
  }
)

watch(
  () => props.isDragging,
  (newValue) => {
    if (newValue) {
      editing.value = false
    }
  }
)

onBeforeMount(() => {
  innerValue.value = props.modelValue
  if (props.addMode) {
    edit()
  }
})

const edit = () => {
  editing.value = true
}

const cancelEdit = () => {
  if (props.addMode) {
    emit('cancel')
  } else {
    editing.value = false
    innerValue.value = props.modelValue
  }
}

const remove = () => {
  emit('remove')
}

const update = () => {
  const trimmedCurrent = (currentValue.value || '').trim()
  const trimmedOriginal = (props.modelValue || '').trim()

  if (props.checkDuplicate(trimmedCurrent, trimmedOriginal)) {
    optionTextField.value.addError(
      t('same_value_exists', {
        field: trimmedCurrent,
      })
    )
  } else {
    emit('update:modelValue', trimmedCurrent)
    editing.value = false
  }
}
</script>

<style lang="less" scoped>
.option {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  justify-content: space-between;
  padding: 0.5rem 1rem;
  background-color: var(--neutral-lightest);
  margin-top: 0.25rem;
  margin-bottom: 0.25rem;
  border-radius: 4px;

  .option-text {
    flex-grow: 1;
    max-width: 38rem;
    color: var(--page-text-color);
  }

  .action-bar {
    display: none;
  }

  &:hover,
  &.active {
    .action-bar {
      display: block;
    }
  }

  &[data-dragging='true'] {
    .action-bar {
      display: none !important;
    }
  }

  &.editing {
    background-color: var(--page-background-color);
    padding-left: 0;
    padding-right: 0;
  }
}
</style>
