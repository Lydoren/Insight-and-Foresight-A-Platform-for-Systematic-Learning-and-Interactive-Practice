import {mathScene} from './scenes-math.js';
import { expansionVisuals } from './expansion.js';
import {physicsScene} from './scenes-physics.js';
import {dataScene} from './scenes-data.js';
import {csScene} from './scenes-cs.js';
import {newScene as mathCsTactileScene} from './tactile-math-cs-scenes.js';
import {newScene as physicsDataTactileScene} from './tactile-physics-data-scenes.js';

// Numerical models remain the source of truth. Scenes only render their state.
export function labScene(type,parameters,result){
  if (Object.hasOwn(expansionVisuals, type)) return expansionVisuals[type](parameters, result);
  return mathCsTactileScene(type,parameters,result) ?? physicsDataTactileScene(type,parameters,result) ?? mathScene(type,parameters,result) ?? physicsScene(type,parameters,result) ?? dataScene(type,parameters,result) ?? csScene(type,parameters,result);
}
