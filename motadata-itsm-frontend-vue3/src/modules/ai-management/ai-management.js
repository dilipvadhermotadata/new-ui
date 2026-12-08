// import { Module } from '@plugins/modular'
import BaseModule from '../baseModules'
import routes from './ai-management-routes'
import config from './config'

class AiManagementModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default AiManagementModule
