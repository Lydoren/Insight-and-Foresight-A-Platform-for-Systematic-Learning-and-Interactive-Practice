import { mountAdvanced } from '../labs/advanced.js';
import { mountGroupedValidation } from '../labs/grouped-validation-ui.js';
import { advancedDefinitions } from '../labs/advanced-config.js';
import { advancedModels } from '../labs/advanced-models.js';
import { expansionDefinitions, expansionModels, expansionVisuals } from '../labs/expansion.js';

// The compiled lesson engine starts with an empty expansion registry. The full
// application has its own complete registry and never depends on this loader.
export function mountLessonSimulation(host, type, options, model) {
  if (!model) throw new Error('缺少实验模型 '+type);
  expansionDefinitions[type] = advancedDefinitions[type] = model.definition;
  expansionModels[type] = advancedModels[type] = model.solve;
  expansionVisuals[type] = model.draw;
  if (type === 'groupedValidation') return mountGroupedValidation(host, options);
  return mountAdvanced(host, type, options);
}
