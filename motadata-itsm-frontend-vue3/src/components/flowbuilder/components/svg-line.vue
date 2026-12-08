<template>
  <path :d="svgPath(points, lineCommand)" fill="none" stroke="#DEE5ED" stroke-width="2" />
</template>

<script setup>
import { brainConfig } from '../utils'

defineOptions({ name: 'SvgLine' })

defineProps({
  points: { type: Array, default: () => [] },
})

function lineCommand(point, i, a) {
  const calculateBazierX1Y1 = `${a[0][0]},${a[0][1] + 80}`
  const calculateBazierX2Y2 = `${a[1][0]},${a[0][1] + -10}`
  const calculateBazierX3Y3 = `${point[0]} ${point[1] + brainConfig.HEIGHT / 2}`
  return `C ${calculateBazierX1Y1} ${calculateBazierX2Y2} ${calculateBazierX3Y3}`
}

function svgPath(points, command) {
  const d = points.reduce(
    (acc, point, i, a) =>
      i === 0
        ? `M ${point[0]},${point[1] - brainConfig.HEIGHT / 2}`
        : `${acc} ${command(point, i, a)}`,
    ''
  )
  return d
}
</script>
