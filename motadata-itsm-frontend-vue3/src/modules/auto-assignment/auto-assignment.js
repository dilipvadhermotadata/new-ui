import BaseModule from '../baseModules'
import routes from './auto-assignment-routes'
import config from './config'

class AutoAssignmentModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default AutoAssignmentModule
