const studioMaterialTypes = new Map([
  ['#/computer-studio/typing', 'training'],
  ['#/computer-studio/project/compiler', 'project'],
  ['#/computer-studio/project/service/filter', 'project'],
  ['#/computer-studio/project/sensor', 'project'],
]);

export function studioMaterials(chapter) {
  return (chapter?.materials ?? []).flatMap(({href, label}) => {
    const kind = studioMaterialTypes.get(href);
    return kind && label ? [{ href, label, kind }] : [];
  });
}
