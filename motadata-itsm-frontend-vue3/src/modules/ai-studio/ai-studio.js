// import { Module } from '@plugins/modular'
import BaseModule from '../baseModules'
import routes from './ai-studio-routes.js'
import config from './config'

class AiManagementModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }

  // Routes for this module are attached under the Setting module routes.
  // Avoid registering standalone routes here to prevent duplicate paths.
  getRoutes() {
    return []
  }
}

export default AiManagementModule
