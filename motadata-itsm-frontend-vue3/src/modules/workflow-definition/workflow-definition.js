import BaseModule from '../baseModules'
import routes from './workflow-definition-routes'
import config from './config'

class WorkflowDefinitionModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default WorkflowDefinitionModule
