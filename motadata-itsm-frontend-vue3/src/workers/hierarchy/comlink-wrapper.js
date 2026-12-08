import { expose } from 'comlink'
import * as worker from './worker'

expose(worker)
