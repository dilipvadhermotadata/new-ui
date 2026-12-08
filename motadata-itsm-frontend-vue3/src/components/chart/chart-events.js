import Color from 'color'

// Gap kept between the column top and the label dropped inside it.
const ROTATED_LABEL_INSET = 4

const isBarLike = (series) => series.type === 'column' || series.type === 'bar'

// Highcharts skips overflow:'justify' for rotated labels, so a vertical label on a column
// tall enough to reach the plot top would spill outside it. Drop it inside the column
// instead, the way justify places a label that has no room beyond the bar.
function justifyRotatedDataLabels(chart) {
  chart.series.forEach((series) => {
    if (series.type !== 'column') {
      return
    }
    ;(series.points || []).forEach((point) => {
      const label = point.dataLabel
      const shape = point.shapeArgs
      if (!label || !label.rotation || !label.alignAttr || !shape) {
        return
      }
      if (label.alignAttr.y >= 0) {
        return
      }
      const top = shape.y + ROTATED_LABEL_INSET
      // Highcharts places the element half the rotated/unrotated height difference below
      // alignAttr.y. Mirror that so the target is absolute — a relative shift would land
      // again on every render pass and walk the label out of the column.
      const rotated = label.getBBox()
      const upright = label.getBBox(undefined, 0)
      label.attr({ y: top + (rotated.height - upright.height) / 2 })
      // keep Highcharts' model in step with where the label actually sits, so the next
      // pass sees it as placed and the contrast pass below reads the new position
      label.alignAttr.y = top
    })
  })
}

// The point's rectangle in the coordinate space alignAttr uses. Bar charts are inverted,
// where shapeArgs stays in the un-inverted space — the same swap Highcharts' own
// ColumnDataLabel.alignDataLabel does before aligning.
function pointBox(chart, series, point) {
  const shape = point.dlBox || point.shapeArgs
  if (!shape || !chart.inverted) {
    return shape
  }
  const xLen = (series.xAxis && series.xAxis.len) || chart.plotSizeX || 0
  const yLen = (series.yAxis && series.yAxis.len) || chart.plotSizeY || 0
  return {
    x: yLen - shape.y - shape.height,
    y: xLen - shape.x - shape.width,
    width: shape.height,
    height: shape.width,
  }
}

// A label sitting on its own bar needs to read against the bar, not the page. Covers both
// labels Highcharts justifies inside (long bars, stacked segments) and the rotated ones
// dropped in above. Highcharts' own 'contrast' is skipped on purpose: its WCAG ratio picks
// black on mid-tone brand colours, which reads badly at label size.
// Position comes from Highcharts' model rather than getBoundingClientRect: on a redraw the
// DOM still holds the label's previous placement, which reads as outside the bar.
function applyInsideLabelContrast(chart) {
  chart.series.forEach((series) => {
    if (!isBarLike(series)) {
      return
    }
    ;(series.points || []).forEach((point) => {
      const label = point.dataLabel
      const graphic = point.graphic
      if (!label || !label.alignAttr || !graphic || !graphic.element) {
        return
      }
      const bar = pointBox(chart, series, point)
      if (!bar) {
        return
      }
      if (label.baseColor === undefined) {
        // SVGLabel keeps text styles on its inner text element, not on itself, so reading
        // label.styles here would cache an empty colour and make the restore a no-op
        const styles = ((label.text || label).styles || {}).color
        label.baseColor = styles || (label.options && label.options.color) || ''
      }
      const box = label.getBBox()
      const x = label.alignAttr.x + box.width / 2
      const y = label.alignAttr.y + box.height / 2
      const inside = x >= bar.x && x <= bar.x + bar.width && y >= bar.y && y <= bar.y + bar.height
      if (!inside) {
        if (label.baseColor) {
          label.css({ color: label.baseColor })
        }
        return
      }
      // series colours are CSS variables, so read what the browser actually painted
      const painted = getComputedStyle(graphic.element).fill
      if (!painted || painted.indexOf('rgb') !== 0) {
        return
      }
      label.css({
        color: Color(painted).isDark()
          ? 'var(--chart-label-on-dark)'
          : 'var(--chart-label-on-light)',
      })
    })
  })
}

export function handleRenderEvent() {
  justifyRotatedDataLabels(this)
  applyInsideLabelContrast(this)
  const anomalySeries = this.series.find((s) => s.options.isAnomalySeries)
  if (anomalySeries && anomalySeries.data.length > 0) {
    const areaSeries = this.series.find((s) => s.type === 'areasplinerange')

    const renderer = areaSeries.group.renderer
    const existingGroup = renderer.boxWrapper.element.getElementById(anomalySeries.options.guid)
    if (existingGroup) {
      existingGroup.remove()
    }
    const group = renderer.g().add()
    group.element.id = anomalySeries.options.guid

    const clipPath = renderer.createElement('mask')

    clipPath.element.id = `mask-${anomalySeries.options.guid}`
    renderer
      .createElement('rect')
      .attr('height', this.clipBox.height)
      .attr('width', this.clipBox.width)
      .attr('x', this.clipBox.x)
      .attr('y', this.clipBox.y)
      .attr('fill', 'white')
      .add(clipPath)
    renderer
      .createElement('path')
      .attr('fill', 'black')
      .attr('d', areaSeries.area.element.getAttribute('d'))
      .add(clipPath)

    clipPath.add(group)
    anomalySeries.group.element.setAttribute('mask', `url(#mask-${anomalySeries.options.guid})`)
    anomalySeries.group.element.childNodes[0].setAttribute(
      'mask',
      `url(#mask-${anomalySeries.options.guid})`
    )
  }
}

export function handleLoadEvent() {
  // Batch all areaspline gradient updates into a single redraw instead of
  // redrawing the entire chart per series (the old `series.update(…, true)`).
  let needsRedraw = false
  this.series.forEach((series) => {
    if (this.options.chart.type === 'areaspline' || series.options.type === 'areaspline') {
      series.update(
        {
          fillColor: {
            linearGradient: {
              x1: 0,
              y1: 0,
              x2: 0,
              y2: 1,
            },
            stops: [
              [0, Color(series.color).alpha(1).toString()],
              [1, Color(series.color).alpha(0.2).toString()],
            ],
          },
        },
        false // defer redraw
      )
      needsRedraw = true
    }
  })
  const min = this.xAxis[0].getExtremes().min
  const max = this.xAxis[0].getExtremes().max
  this.userOptions.initialTimeRange = { min, max }
  renderLegendElements.call(this)
  // Single redraw for all batched series updates
  if (needsRedraw) this.redraw()
}

export function renderLegendElements() {
  // legend.render() ignores `enabled`, so a disabled legend would be drawn anyway
  if (!this.legend?.options.enabled) return
  if (this.legend) {
    this.legend.destroy()
  }
  // distance between 2 elements
  let itemDistance = this.legend.options.itemDistance
  // the biggest element
  let maxItemWidth = this.legend.maxItemWidth
  // make the width of the legend in the size of 2 largest elements + distance
  let nextLegendWidth = maxItemWidth * 2 + itemDistance
  // container width
  let boxWidth = this.plotBox.width
  // if the length of the 2 largest elements + the distance between them is less than the width of 			container, we make 1 row, else set legend width 2 max elements + distance between
  if (boxWidth < nextLegendWidth) {
    this.legend.options.width = maxItemWidth
  } else {
    this.legend.options.width = nextLegendWidth
  }

  // Only re-render the legend, NOT the entire chart.
  // The previous this.render() caused a cascading re-render loop that froze the UI.
  this.legend.render()
}

