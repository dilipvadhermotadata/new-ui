<template>
  <ATag
    v-if="visible"
    :class="tagClass"
    :closable="false"
    :color="tagColor"
    v-bind="$attrs"
    @click="onClick"
  >
    <slot />

    <MConfirmBtn
      v-if="confirmable && closable"
      @confirm="handleClose"
      :cancelText="cancelText"
      :okText="okText"
    >
      <template #title>
        <slot name="confirm-title" />
      </template>
      <span id="close-button">
        <MIcon name="times" size="xs" />
      </span>
    </MConfirmBtn>

    <a
      @click.stop="handleClose"
      style="color: inherit"
      v-if="!confirmable && closable"
    >
      <MIcon name="times" size="xs" />
    </a>
  </ATag>
</template>

<script setup>
import { computed, defineEmits, defineProps } from "vue";
import { Tag as ATag } from "ant-design-vue";

import ColorPalette from "../../style/colorPalette";
import MIcon from "../Icon";
import MConfirmBtn from "../ConfirmBtn/ConfirmBtn.vue";

const emit = defineEmits(["close", "click"]);

defineOptions({
  name: "MTag",
});

const props = defineProps({
  closable: {
    type: Boolean,
    default: true,
  },
  color: String,
  rounded: Boolean,
  visible: {
    type: Boolean,
    default: true,
  },
  variant: String,
  confirmable: Boolean,
  cancelText: {
    type: String,
    default: "Cancel",
  },
  okText: {
    type: String,
    default: "Yes",
  },
});

const tagColor = computed(() => {
  if (props.color) return props.color;
  return ColorPalette[props.variant] || undefined;
});

const tagClass = computed(() => ({
  "neutral-ligher": props.variant === "neutral-lighter",
  "dropdown-trigger-tag": props.variant === "dropdown-trigger",
  default: props.variant === "default",
  rounded: props.rounded,
}));

function handleClose(e) {
  if (e) {
    e.stopPropagation();
  }
  emit("close");
}

function onClick(e) {
  emit("click", e);
}
</script>
