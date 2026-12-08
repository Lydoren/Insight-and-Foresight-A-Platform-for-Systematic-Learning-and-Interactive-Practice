const viewKey = Symbol.for('shiji.learning-view');
export const view = globalThis[viewKey] ??= {
  subject:'all', level:'all', search:'', graphSearch:'', graphSubject:'all', graphZoom:1,
  graphNode:null, lab:'vector', practiceSubject:'math', practiceMode:'all', question:0,
  choice:null, checked:false, hints:0, projectSubject:'all', projectLevel:'all', noteTab:false,
};
