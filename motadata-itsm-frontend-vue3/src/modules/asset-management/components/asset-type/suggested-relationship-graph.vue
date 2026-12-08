<template>
  <div
    class="ci-relationship-graph-container relative flex flex-1 min-h-0"
    style="direction: ltr; min-height: calc(100vh - 250px)"
  >
    <div ref="cyContainer" class="w-full" style="height: calc(100vh - 250px)" />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, createApp, h } from 'vue'
import { useCiTypeComputed } from '@/state/ci-type/helpers'
import buildGraph from '@/modules/asset/components/relationship/graph-builder'
import GraphNode from './graph-node.vue'
import { flattenRecursive } from '@/data/recursive'

defineOptions({ name: 'SuggestedRelationshipGraph' })

const emit = defineEmits(['delete', 'edit'])

const props = defineProps({
  relationships: {
    type: Array,
    default() {
      return []
    },
  },
  source: {
    type: Object,
    required: true,
  },
  relationshipTypes: {
    type: Array,
    default() {
      return []
    },
  },
})

const cyContainer = ref(null)
const elements = ref([])
let cy = null
let selectedId = null

const { ciTypes } = useCiTypeComputed()

const flatternCIType = computed(() => {
  return flattenRecursive(ciTypes.value)
})

const relationshipTypesMap = computed(() => {
  if (!Array.isArray(props.relationshipTypes)) {
    return {}
  }
  return props.relationshipTypes.reduce((map, type) => {
    if (type && type.id !== undefined) {
      map[type.id] = type
    }
    return map
  }, {})
})

watch(
  () => props.relationships,
  () => {
    buildElements()
    rebuildGraph()
  },
  { deep: true }
)

watch(
  ciTypes,
  () => {
    buildElements()
    rebuildGraph()
  },
  { deep: true }
)

function getCIType(id) {
  const ciItem = flatternCIType.value.find((ci) => ci.id === id)
  if (ciItem) {
    return {
      label: ciItem.name,
      icon: `${(ciItem.systemName || '').split(' ').join('').toLowerCase() || ''}Icon`,
    }
  }
  return undefined
}

function rebuildGraph() {
  if (cy) {
    const selectedNode = cy.nodes(':selected').first().data()
    selectedId = (selectedNode || {}).id
  }
  destroyChart()
  makeGraph()
}

function destroyChart() {
  if (cy) {
    cy.panzoom('destroy')
    cy.destroy()
    cy = null
  }
}

function makeGraph() {
  cy = buildGraph(cyContainer.value, elements.value)
  cy.userZoomingEnabled(false)
  cy.nodeHtmlLabel([
    {
      query: 'node',
      halign: 'center',
      valign: 'center',
      halignBox: 'center',
      valignBox: 'center',
      cssClass: '',
      tpl(data) {
        const selectedNode = cy.nodes(':selected').first().data()
        // In Vue 3, use createApp to render the component to HTML
        const container = document.createElement('div')
        const app = createApp({
          render() {
            return h(GraphNode, {
              node: data,
              selected: selectedNode && selectedNode.id === data.id,
            })
          },
        })
        app.mount(container)
        const html = container.innerHTML
        app.unmount()
        return html
      },
    },
  ])
  cy.center()
  cy.nodes().on('click', (e) => {
    const DELETE_RELATION = 'delete-relation'
    const element = e.target
    const elementDom = e.originalEvent.target
    selectedId = element.id()
    if (elementDom.id === DELETE_RELATION) {
      emit('delete', element.data())
      return
    }
    emit('edit', element.data())
  })
}

function buildElements() {
  const source = props.source
  const data = [
    {
      id: Number(source.id),
      sourceTypeId: source.id,
      mainSourceId: source.id,
      children: props.relationships,
    },
  ]
  const reduce = (prevResult, node) => {
    const prevResults = [...prevResult]
    const current = [
      buildNode(node),
      ...(node.children || []).map(buildNode),
      ...(node.children || []).map((relation) => buildEdge(node, relation)),
      ...(node.children || []).reduce(reduce, []),
    ]
    return [...prevResults, ...current]
  }
  elements.value = data.reduce(reduce, [])
}

function buildNode(relation) {
  const id = `node-${relation.destinationTypeId}-${relation.relationTypeId}`
  return {
    group: 'nodes',
    width: 'label',
    height: 'label',
    ...(id === selectedId ? { selected: true } : {}),
    data: {
      ...relation,
      ...(relation.destinationTypeId ? { relationId: relation.id } : {}),
      refId: relation.refId,
      mainSourceId: props.source.id,
      children: undefined,
      ...getCIType(relation.destinationTypeId || relation.sourceTypeId),
      id,
    },
  }
}

function buildEdge(source, relation) {
  const relationType = relationshipTypesMap.value[relation.relationTypeId]
  return {
    group: 'edges',
    data: {
      ...relation,
      children: undefined,
      label: 'test',
      relation: relation.inverse ? relationType.inverseName : relationType.directName,
      id: `edge-${relation.id}`,
      ...(relation.inverse
        ? {
            target: `node-${source.destinationTypeId}-${source.relationTypeId}`,
            source: `node-${relation.destinationTypeId}-${relation.relationTypeId}`,
          }
        : {
            source: `node-${source.destinationTypeId}-${source.relationTypeId}`,
            target: `node-${relation.destinationTypeId}-${relation.relationTypeId}`,
          }),
    },
    pannable: false,
  }
}

onMounted(() => {
  buildElements()
})

onBeforeUnmount(() => {
  destroyChart()
})
</script>

<style lang="less">
@import 'cytoscape-panzoom/cytoscape.js-panzoom.css';

.cy-panzoom {
  top: 10px;
  right: 60px;
  z-index: 2;

  .fa.fa-expand {
    &::before {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      content: ' ';
      background: url("data:image/svg+xml,%3Csvg aria-hidden='true' focusable='false' data-prefix='fal' data-icon='building' role='img' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 448 512' class='svg-inline--fa fa-expand fa-w-14 fa-lg'%3E%3Cpath fill='%237b8fa5' d='M0 180V56c0-13.3 10.7-24 24-24h124c6.6 0 12 5.4 12 12v40c0 6.6-5.4 12-12 12H64v84c0 6.6-5.4 12-12 12H12c-6.6 0-12-5.4-12-12zM288 44v40c0 6.6 5.4 12 12 12h84v84c0 6.6 5.4 12 12 12h40c6.6 0 12-5.4 12-12V56c0-13.3-10.7-24-24-24H300c-6.6 0-12 5.4-12 12zm148 276h-40c-6.6 0-12 5.4-12 12v84h-84c-6.6 0-12 5.4-12 12v40c0 6.6 5.4 12 12 12h124c13.3 0 24-10.7 24-24V332c0-6.6-5.4-12-12-12zM160 468v-40c0-6.6-5.4-12-12-12H64v-84c0-6.6-5.4-12-12-12H12c-6.6 0-12 5.4-12 12v124c0 13.3 10.7 24 24 24h124c6.6 0 12-5.4 12-12z' class=''%3E%3C/path%3E%3C/svg%3E")
        center center no-repeat;
    }
  }

  .fa.fa-plus {
    &::before {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      content: ' ';
      background: url("data:image/svg+xml,%3Csvg aria-hidden='true' focusable='false' data-prefix='fal' data-icon='building' role='img' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 448 512' class='svg-inline--fa fa-expand fa-w-14 fa-lg'%3E%3Cpath fill='%237b8fa5' d='M416 208H272V64c0-17.67-14.33-32-32-32h-32c-17.67 0-32 14.33-32 32v144H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h144v144c0 17.67 14.33 32 32 32h32c17.67 0 32-14.33 32-32V304h144c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z' class=''%3E%3C/path%3E%3C/svg%3E")
        center center no-repeat;
    }
  }

  .fa.fa-minus {
    &::before {
      position: absolute;
      top: 0;
      right: 0;
      bottom: 0;
      left: 0;
      content: ' ';
      background: url("data:image/svg+xml,%3Csvg aria-hidden='true' focusable='false' data-prefix='fal' data-icon='building' role='img' xmlns='http://www.w3.org/2000/svg' viewBox='0 0 448 512' class='svg-inline--fa fa-expand fa-w-14 fa-lg'%3E%3Cpath fill='%237b8fa5' d='M416 208H32c-17.67 0-32 14.33-32 32v32c0 17.67 14.33 32 32 32h384c17.67 0 32-14.33 32-32v-32c0-17.67-14.33-32-32-32z' class=''%3E%3C/path%3E%3C/svg%3E")
        center center no-repeat;
    }
  }
}

.ci-relationship-graph-container {
  .ci-relationship-node-box {
    border-radius: 8px;
    padding: 0.75rem;
    background-color: #ffffff;

    height: 46px !important;
    color: var(--primary);
    cursor: pointer;
    border: 1px solid var(--primary);

    &.selected-node {
      background-color: var(--primary);
      color: #ffffff;

      border-color: var(--primary);

      .text-neutral-light {
        color: white;

        svg {
          fill: currentcolor;

          path {
            fill: currentcolor;
          }
        }
      }
    }
  }
}
</style>
