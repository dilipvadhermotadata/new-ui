import BaseModule from '../baseModules'
import routes from './advanced-workflow-routes'
import config from './config'

class AdvancedWorkflowModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default AdvancedWorkflowModule
