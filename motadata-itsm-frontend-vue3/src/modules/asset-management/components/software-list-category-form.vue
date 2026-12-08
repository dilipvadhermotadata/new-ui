<template>
  <MPopover
    ref="mPopoverRef"
    v-model:open="isOpen"
    trigger="click"
    overlay-class-name="form-overlay"
    :placement="popoverPlacement"
    :overlay-style="{ minWidth: `${minWidth}px` }"
  >
    <template #trigger>
      <slot name="trigger" />
    </template>
    <template #content>
      <MRow :gutter="0">
        <MCol class="w-64">
          <MRow class="text-ellipsis">
            <MCol class="text-ellipsis">
              <h6 class="text-primary text-ellipsis"><slot name="heading" /></h6>
            </MCol>
          </MRow>
          <MRow>
            <MCol :size="12">
              <div v-for="(item, index) in list" :key="item" class="flex flex-col">
                <InlineEdit
                  :field="tc(type)"
                  :model-value="item"
                  :check-duplicate="handleDuplicateCheck"
                  :rules="{
                    required: true,
                    max: 150,
                  }"
                  @update:model-value="handleUpdate($event, index)"
                  @remove="handleRemove(item)"
                />
              </div>
            </MCol>
          </MRow>
          <MRow v-if="addOption">
            <MCol>
              <InlineEdit
                :field="tc(type)"
                add-mode
                :check-duplicate="handleDuplicateCheck"
                :rules="{
                  required: true,
                  max: 150,
                }"
                @cancel="addOption = false"
                @update:model-value="handleAdd"
              />
            </MCol>
          </MRow>
          <MRow class="mt-2">
            <MCol>
              <MButton
                v-if="!addOption"
                id="add-btn"
                size="small"
                outline
                @click="addOption = true"
              >
                {{ t('add_type', { type: type }) }}
              </MButton>
            </MCol>
          </MRow>
          <MRow class="mt-4 justify-end" :gutter="0">
            <MButton
              id="save-btn"
              :disabled="list.length === 0"
              :loading="processing"
              variant="primary"
              class="mx-1"
              @click="onSubmit"
            >
              {{ t('save_type', { type: tc(type, list.length) }) }}
            </MButton>
            <MButton id="cancel-btn" variant="default" @click="hide">
              {{ t('cancel') }}
            </MButton>
          </MRow>
        </MCol>
      </MRow>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'

defineOptions({ name: 'SoftwareListCategoryForm' })

const props = defineProps({
  minWidth: {
    type: Number,
    default: 450,
  },
  placement: {
    type: String,
    default: 'bottomLeft',
  },
  type: {
    type: String,
    default: 'category',
  },
  parent: {
    type: Object,
    default: undefined,
  },
  apiFn: {
    type: Function,
    required: true,
  },
})

const emit = defineEmits(['submit'])

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()

const mPopoverRef = ref(null)
const isOpen = ref(false)
const list = ref([])
const addOption = ref(true)
const processing = ref(false)

const popoverPlacement = computed(() => {
  return isRtl.value ? 'bottomRight' : 'bottomLeft'
})

function hide() {
  isOpen.value = false
  list.value = []
  addOption.value = true
}

function handleUpdate(item, index) {
  list.value = [...list.value.slice(0, index), item, ...list.value.slice(index + 1)]
}

function handleRemove(item) {
  list.value = list.value.filter((f) => f !== item)
}

function handleDuplicateCheck(value, exclude) {
  let occurences = 0
  list.value
    .filter((f) => f !== exclude)
    .forEach((o) => {
      if (o === value) {
        occurences++
      }
    })
  return occurences > 0
}

function handleAdd(item) {
  list.value = [...list.value, item]
  addOption.value = false
}

function onSubmit() {
  processing.value = true
  const data = list.value.map((name) => {
    const d = { name }
    if (props.parent) {
      d.parentId = props.parent.id
    }
    return d
  })
  return props
    .apiFn(data)
    .then((response) => {
      emit('submit', response)
      list.value = []
      hide()
    })
    .finally(() => {
      processing.value = false
    })
}
</script>
