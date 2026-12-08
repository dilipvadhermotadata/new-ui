import BaseModule from '../baseModules'
import routes from './my-tasks-routes'
import config from './config'

class MyTasksModule extends BaseModule {
  constructor() {
    /** string name this name is used to get module from module manager */
    super(config.name, config)
    this.routes = routes
  }
}

export default MyTasksModule
