import BaseModule from '../baseModules'
import routes from './auto-task-create-routes'
import config from './config'

class AutoTaskCreateModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default AutoTaskCreateModule
