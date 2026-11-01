import {mathScene} from './scenes-math.js';
import {physicsScene} from './scenes-physics.js';
import {dataScene} from './scenes-data.js';
import {csScene} from './scenes-cs.js';

// Numerical models remain the source of truth. Scenes only render their state.
export function labScene(type,parameters,result){
  return mathScene(type,parameters,result) ?? physicsScene(type,parameters,result) ?? dataScene(type,parameters,result) ?? csScene(type,parameters,result);
}
