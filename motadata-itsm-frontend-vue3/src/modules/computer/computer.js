import BaseModule from '../baseModules'
import routes from './computer-routes'
import config from './config'

class ComputerModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ComputerModule
