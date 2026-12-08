<template>
  <slot />
</template>

<script setup>
import { ref, reactive, computed, watch, provide } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import FindIndex from 'lodash/findIndex'
import { generateId } from '@/utils/id'
import { hierarchy, tree } from 'd3-hierarchy'
import { buildHierarchy, findValueObject } from '@/data/recursive'
import {
  searchBrainsApi,
  createBrainApi,
  updateBrainApi,
  deleteBrainApi,
} from '@/modules/it-infrastructure/api/ai-bot-api'
import { brainTypeConstants, allowedMultipleChildBrains } from '@/data/ai-bot'
import { brainConfig, START_BRAIN } from '../utils'
import { useI18n } from '@/composables/useI18n'
import Hammer from 'hammerjs'

defineOptions({ name: 'CanvasProvider' })

const props = defineProps({
  flowId: { type: [Number, String], required: true },
})

const { tc } = useI18n()

const MAX_SCALE = 5
const MIN_SCALE = 0.25
const MAX_SLIDER_DELTAY = 88
const MIN_SLIDER_DELTAY = 1

const isDragging = ref(false)
const canvasDeltaX = ref(0)
const canvasDeltaY = ref(0)
const lastCanvasDeltaX = ref(0)
const lastCanvasDeltaY = ref(0)
const canvasScale = ref(1)
const canvasWidth = ref(0)
const dragingControl = ref({})
const brains = ref([])
const links = ref([])
const availableBrains = ref([])
const currentActiveBrain = ref(null)
const editingBrainFactoryValue = ref(null)
const sliderDeltaY = ref(66)
const lastSliderDeltaY = ref(66)

const canvasCenterPoint = computed(() => {
  return canvasWidth.value / 2 - brainConfig.WIDTH
})

const brainLinks = computed(() => {
  const points = []
  links.value.forEach((link) => {
    points.push({
      start: [link.source.x + brainConfig.WIDTH / 2, link.source.y + brainConfig.HEIGHT - 1],
      end: [link.target.x + brainConfig.WIDTH / 2, link.target.y + 1],
    })
  })
  return points
})

function getBrains() {
  return searchBrainsApi(props.flowId).then((data) => {
    availableBrains.value = [START_BRAIN, ...(data.items || [])]
  })
}

function init(list) {
  const prepairedHierarchy = buildHierarchy(list)
  getTree(prepairedHierarchy[0])
}

function getTree(data) {
  const root = hierarchy(data)
  root.dx = brainConfig.WIDTH + brainConfig.HORIZONTAL_SPACE
  root.dy = brainConfig.HEIGHT + brainConfig.VERTICAL_SPACE
  const treeData = tree().nodeSize([root.dx, root.dy])(root)
  const brainsList = []
  treeData.each((t) => {
    brainsList.push(t)
  })
  links.value = treeData.links()
  brains.value = brainsList
}

function dropBrain(control, parentBrain) {
  let childId
  if (allowedMultipleChildBrains.indexOf(parentBrain.data.type) === -1) {
    const c =
      parentBrain.children && parentBrain.children.length === 1 ? parentBrain.children[0] || {} : {}
    childId = c.data && c.data.id
  }
  const newBrain = {
    ...control,
    guid: generateId(),
    id: generateId(),
    name: `New ${control.title}`,
    variableName: `New ${control.title}`.replace(/[^A-Z0-9]/gi, '_'),
    parentId: parentBrain.data.id,
    ...(control.type === brainTypeConstants.USER_DATE ? { dateInputType: 'date' } : {}),
    ...([brainTypeConstants.UTILITY_DECISION, brainTypeConstants.SEARCH_UTILITY].indexOf(
      control.type
    ) >= 0
      ? { qualifications: { groups: [], operators: [] } }
      : {}),
    ...([brainTypeConstants.PLUGIN_UTILITY, brainTypeConstants.SEARCH_UTILITY].indexOf(
      control.type
    ) >= 0
      ? { noDataMessage: 'No Record Found' }
      : {}),
    guiParentId: parentBrain.data.id,
    childId,
  }
  let updatedBrains = availableBrains.value
  if (childId) {
    updatedBrains = updatedBrains.map((b) => ({
      ...b,
      parentId: b.id === childId ? newBrain.id : b.parentId,
    }))
    updatedBrains = [...updatedBrains, newBrain]
  } else {
    updatedBrains = [...availableBrains.value, newBrain]
  }
  availableBrains.value = updatedBrains
  setCurrentActiveBrain(newBrain)
}

function setCurrentActiveBrain(brain) {
  currentActiveBrain.value = brain
  editingBrainFactoryValue.value = CloneDeep(brain)
}

function cancelAddingBrain() {
  if (typeof currentActiveBrain.value.id === 'string') {
    removeFlowBrain(currentActiveBrain.value, false)
  } else {
    updateSingleBrain(editingBrainFactoryValue.value)
  }
  clearCurrentActiveBrain()
}

function clearCurrentActiveBrain() {
  currentActiveBrain.value = null
  editingBrainFactoryValue.value = null
}

function convertCurrentActiveBrainToField() {
  if (
    currentActiveBrain.value.type === brainTypeConstants.UTILITY_DECISION &&
    !currentActiveBrain.value.qualifications.groups.length
  ) {
    // errorNotification equivalent - using console for now
    console.error(`${tc('condition', 2)} are required`)
    const error = 'error'
    return Promise.reject(error)
  }
  if (typeof currentActiveBrain.value.id === 'string') {
    return createBrainApi(props.flowId, currentActiveBrain.value).then((data) => {
      const parentBrain = availableBrains.value.find((b) => b.id === data.parentId)
      if (
        [
          brainTypeConstants.UTILITY_ACTION,
          brainTypeConstants.PLUGIN_UTILITY,
          brainTypeConstants.SEARCH_UTILITY,
        ].indexOf(data.type) >= 0
      ) {
        getBrains()
      } else if (parentBrain && parentBrain.type === brainTypeConstants.BOT_MULTIFLOW) {
        getBrains()
      } else if (currentActiveBrain.value.childId) {
        getBrains()
      } else {
        updateSingleBrain(data)
      }
    })
  }
  return updateSingleBrain(currentActiveBrain.value, true)
}

function updateSingleBrain(brain, syncToServer) {
  const index = FindIndex(availableBrains.value, {
    guid: brain.data ? brain.data.guid : brain.guid,
  })
  if (index !== -1) {
    availableBrains.value = [
      ...availableBrains.value.slice(0, index),
      brain,
      ...availableBrains.value.slice(index + 1),
    ]
  }
  if (syncToServer) {
    return updateBrainApi(brain)
  }
  return Promise.resolve()
}

function removeFlowBrain(brain, syncToServer = true) {
  const brainGuid = brain.data ? brain.data.guid : brain.guid
  let updatedBrains = availableBrains.value
  if (!syncToServer) {
    updatedBrains = availableBrains.value.map((b) => ({
      ...b,
      parentId:
        b.parentId === currentActiveBrain.value.id
          ? currentActiveBrain.value.guiParentId
          : b.parentId,
    }))
  }
  availableBrains.value = updatedBrains.filter((b) => b.guid !== brainGuid)
  if (syncToServer) {
    return deleteBrainApi(brain.data.id).then(() => {
      getBrains()
    })
  }
}

function setCanvasLayoutWidth(width) {
  canvasWidth.value = width
}

function handleMouseDown(element) {
  isDragging.value = true
  var hammertime = new Hammer(element)
  hammertime.get('pan').set({ direction: Hammer.DIRECTION_ALL })
  hammertime.get('swipe').set({ direction: Hammer.DIRECTION_VERTICAL })
  hammertime.on('pan', handlePan)
}

function handleMouseUp(element) {
  isDragging.value = false
  lastCanvasDeltaX.value = canvasDeltaX.value
  lastCanvasDeltaY.value = canvasDeltaY.value
}

function calculationPanBasedOnValue(x, y) {
  const STEPS = 20
  if (x < 0) canvasDeltaX.value = canvasDeltaX.value - STEPS
  if (x > 0) canvasDeltaX.value = canvasDeltaX.value + STEPS
  if (y < 0) canvasDeltaY.value = canvasDeltaY.value - STEPS
  if (y > 0) canvasDeltaY.value = canvasDeltaY.value + STEPS
}

function calculationBasedOnDelta(delta) {
  if (delta !== null) {
    if (delta > 0 && canvasScale.value + 0.15 <= MAX_SCALE) {
      const newScale = canvasScale.value + 0.15
      canvasScale.value = newScale
      const deltaY = MAX_SLIDER_DELTAY - newScale / 0.05
      if (deltaY >= MIN_SLIDER_DELTAY && deltaY <= MAX_SLIDER_DELTAY) {
        sliderDeltaY.value = deltaY
        lastSliderDeltaY.value = deltaY
      }
    }
    if (delta < 0 && canvasScale.value - 0.15 >= MIN_SCALE) {
      const newScale = canvasScale.value - 0.15
      canvasScale.value = newScale
      const deltaY = MAX_SLIDER_DELTAY - newScale / 0.05
      if (deltaY >= MIN_SLIDER_DELTAY && deltaY <= MAX_SLIDER_DELTAY) {
        sliderDeltaY.value = deltaY
        lastSliderDeltaY.value = deltaY
      }
    }
  }
}

function onWheel(e) {
  let delta = null
  if (!e) e = window.event
  if (e.wheelDelta) {
    delta = e.wheelDelta / 60
  } else if (e.detail) {
    delta = -e.detail / 2
  }
  calculationBasedOnDelta(delta)
}

function updateSliderDeltaY(delta) {
  sliderDeltaY.value = delta
  const scale = (MAX_SLIDER_DELTAY - delta) * 0.05
  if (scale <= MAX_SCALE && scale >= MIN_SCALE) {
    canvasScale.value = scale
  }
}

function updateLastSliderDeltaY(delta) {
  lastSliderDeltaY.value = delta
}

function handlePan(e) {
  canvasDeltaX.value = lastCanvasDeltaX.value + e.deltaX
  canvasDeltaY.value = lastCanvasDeltaY.value + e.deltaY
}

function setDragingControl(event, control) {
  dragingControl.value = { event, control }
}

// Provide reactive canvas context
const canvasContext = reactive({
  get transform() {
    return {
      canvasDeltaX: canvasDeltaX.value,
      canvasDeltaY: canvasDeltaY.value,
      canvasScale: canvasScale.value,
    }
  },
  get isDragging() {
    return isDragging.value
  },
  get canvasDeltaX() {
    return canvasCenterPoint.value + canvasDeltaX.value
  },
  get canvasDeltaY() {
    return 40 + canvasDeltaY.value
  },
  get canvasScale() {
    return canvasScale.value
  },
  get dragingControl() {
    return dragingControl.value
  },
  get availableBrains() {
    return availableBrains.value
  },
  get brains() {
    return brains.value
  },
  get brainLinks() {
    return brainLinks.value
  },
  get currentActiveBrain() {
    return currentActiveBrain.value
  },
  get sliderDeltaY() {
    return sliderDeltaY.value
  },
  get lastSliderDeltaY() {
    return lastSliderDeltaY.value
  },
  onMouseDown: handleMouseDown,
  onMouseUp: handleMouseUp,
  onWheel,
  dragStart() {
    isDragging.value = true
  },
  setDragingControl,
  setCanvasLayoutWidth,
  dropBrain,
  setCurrentActiveBrain,
  cancelAddingBrain,
  clearCurrentActiveBrain,
  convertCurrentActiveBrainToField,
  removeFlowBrain,
  updateSliderDeltaY,
  updateLastSliderDeltaY,
  calculationBasedOnDelta,
  calculationPanBasedOnValue,
})

provide('canvasContext', canvasContext)

// Watch availableBrains and init tree
watch(
  availableBrains,
  (newValue) => {
    if (newValue.length) {
      init(newValue)
    }
  },
  { immediate: true }
)

// Created logic
getBrains()
</script>
