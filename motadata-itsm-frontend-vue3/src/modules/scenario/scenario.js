import BaseModule from '../baseModules'
import routes from './scenario-routes'
import config from './config'

class ScenarioModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ScenarioModule
