/** Locate the first mismatch in display order using a JSON-style field path. */
export function firstCodingDifference(actual, expected, path='$') {
  if (actual===expected) return null;
  const arrays=Array.isArray(expected);
  if (!expected || !actual || typeof expected!=='object' || typeof actual!=='object' || arrays!==Array.isArray(actual)) {
    return {path,reason:'值不同'};
  }
  const field=key=>arrays?path+'['+key+']':path+'['+JSON.stringify(key)+']';
  for (const key of Object.keys(expected)) {
    if (!Object.hasOwn(actual,key)) return {path:field(key),reason:'缺少字段或元素'};
    const difference=firstCodingDifference(actual[key],expected[key],field(key));
    if (difference) return difference;
  }
  const extra=Object.keys(actual).find(key=>!Object.hasOwn(expected,key));
  return extra===undefined?null:{path:field(extra),reason:'多出字段或元素'};
}
