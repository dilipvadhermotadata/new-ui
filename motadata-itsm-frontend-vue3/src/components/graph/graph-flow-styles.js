// Vue Flow ships its node/edge layout as plain CSS and renders unusable without
// it. Imported through here so every graph host picks up the same pair, plus
// the sizing rule that makes its root fill a flex canvas.
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import './graph-flow-styles.less'
