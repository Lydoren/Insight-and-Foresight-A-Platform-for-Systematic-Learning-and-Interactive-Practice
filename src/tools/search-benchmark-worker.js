import { runSearchBenchmark } from './search-benchmark.js';

self.addEventListener('message', ({data:config})=>{
  try {
    self.postMessage({evidence:runSearchBenchmark(config)});
  } catch (error) {
    self.postMessage({error:error.message || '未能完成实测。'});
  }
},{once:true});
