import BaseModule from '../baseModules'
import Routes from './my-team-routes.js'
import configs from './config'

class MyTeamModule extends BaseModule {
  /**
   * @constructor
   * @param {{ [key: string]: string }} config
   */
  constructor(config = configs) {
    // string name this name is used to get module from module manager
    super(config.name, config)
    this.routes = Routes
  }
}

export default MyTeamModule
