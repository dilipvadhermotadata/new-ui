<template>
  <a-row
    :align="align == 'center' ? 'middle' : align"
    :gutter="gutter"
    :justify="justify"
    class="row"
    v-bind="$attrs"
  >
    <slot />
  </a-row>
</template>

<script setup>
import { provide, ref } from "vue";
import { Row as ARow } from "ant-design-vue";

defineOptions({ name: "MRow" });

defineProps({
  gutter: { type: [Number, Object], default: () => ({ xs: 8, sm: 24, md: 12, lg: 12 }) },
  align: String,
  justify: String,
  type: { type: String, default: "flex" },
});

const colSpans = ref([]);

function registerCol(span) {
  colSpans.value.push(span);
}
function unregisterCol(span) {
  const i = colSpans.value.indexOf(span);
  if (i > -1) colSpans.value.splice(i, 1);
}

provide("colSpans", colSpans);
provide("registerCol", registerCol);
provide("unregisterCol", unregisterCol);

</script>
 