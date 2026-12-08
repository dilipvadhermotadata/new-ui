<template>
  <span>
    <slot
      :close="hide"
      :open="show"
      :toggle="toggle"
      name="trigger"
      v-if="$slots.trigger"
    >
      <m-button v-if="showDefaultTrigger" @click="show">Open Modal</m-button>
    </slot>
    <a-modal
      :centered="centered"
      :closable="closable"
      :confirmLoading="confirmLoading"
      :destroyOnClose="true"
      :maskClosable="false"
      :open="isOpen"
      :width="width"
      :wrapClassName="overlayClassName"
      @cancel="handleCancel"
      @change="handleInternalChange"
      @ok="handleSuccess"
    >
      <template #title v-if="$slots.title">
        <slot name="title">
          <h4 class="m-0">Modal Title</h4>
        </slot>
      </template>
      <template #footer v-if="$slots.footer">
        <slot :cancel="handleCancel" :success="handleSuccess" name="footer">
          <m-button @click="handleCancel" variant="default">Cancel</m-button>
          <m-button @click="handleSuccess">Ok</m-button>
        </slot>
      </template>
      <slot />
    </a-modal>
  </span>
</template>

<script setup>
import { toRefs, computed } from "vue";
import { Modal as AModal } from "ant-design-vue";

import { MButton } from "../";
import { useVisibility } from "../../composables/toggle";

defineOptions({
  name: "MModal",
});
const props = defineProps({
  // Support both patterns
  visible: { type: Boolean, default: undefined }, // v-model:visible
  open: { type: Boolean, default: undefined }, // legacy/open prop
  defaultOpen: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  closable: { type: Boolean, default: false },
  // UI props
  preventAutoCloseOnConfirm: { type: Boolean, default: false },
  centered: {
    type: Boolean,
  },
  confirmLoading: {
    type: Boolean,
  },
  width: {
    type: Number,
  },
  overlayClassName: {
    type: String,
  },
  showDefaultTrigger: { type: Boolean, default: false },
});
const {
  centered,
  confirmLoading,
  width,
  overlayClassName,
  preventAutoCloseOnConfirm,
} = toRefs(props);
const emit = defineEmits([
  "success",
  "cancel",
  "show",
  "hide",
  "toggle",
  "visibleChange",
  "update:visible",
]);

// Merge visibility sources: prefer controlled `visible`, else `open`, else internal
const mergedForVisibility = {
  open: computed(() =>
    props.visible !== undefined ? props.visible : props.open
  ),
  disabled: computed(() => props.disabled),
  defaultOpen: computed(() => props.defaultOpen),
};

const { isOpen, toggle, show, hide, visibleChange } = useVisibility(
  mergedForVisibility,
  emit
);

// When parent uses v-model:visible, emit updates; otherwise change internal state
function setVisible(value) {
  if (props.visible !== undefined) {
    emit("update:visible", value);
    emit("visibleChange", value);
    emit(value ? "show" : "hide");
    return;
  }
  visibleChange(value);
}

// Expose methods for parent components to control the modal
defineExpose({
  show,
  hide,
  toggle,
  visibleChange: setVisible,
});

const handleSuccess = () => {
  emit("success");
  if (!preventAutoCloseOnConfirm.value) {
    setVisible(false);
  }
};
const handleCancel = () => {
  emit("cancel");
  setVisible(false);
};
// Some integrations listen to @change
const handleInternalChange = (val) => {
  setVisible(val);
};
</script>
