// import { createApp } from 'vue'
// import upperFirst from 'lodash/upperFirst'
// import camelCase from 'lodash/camelCase'

// const app = createApp({})

// // Use import.meta.glob instead of require.context
// const layouts = import.meta.glob('./*.vue', { eager: true })

// Object.entries(layouts).forEach(([fileName, module]) => {
//   const layout = module.default
//   const fileComponentName = upperFirst(
//     camelCase(
//       fileName
//         // Remove the "./" from the beginning
//         .replace(/^\.\//, '')
//         // Remove the file extension from the end
//         .replace(/\.\w+$/, '')
//     )
//   )
//   const componentName = layout.name || fileComponentName
//   app.component(componentName, layout)
// })

// export default app
