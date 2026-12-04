// A discrete timeline driven by elapsed time. No timers survive unmount.
export function createPlayback({getMax,onFrame,onState=()=>{},interval=90,request=globalThis.requestAnimationFrame?.bind(globalThis),cancel=globalThis.cancelAnimationFrame?.bind(globalThis),reducedMotion=(globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches||globalThis.document?.body?.classList?.contains('reduce-motion')||false)}){
 let step=0,speed=1,running=false,disposed=false,handle=null,last=null,accumulated=0;
 const state=()=>({step,speed,running,total:Math.max(0,getMax()),reducedMotion});
 const emit=()=>{onFrame(step);onState(state());};
 const stop=()=>{running=false;if(handle!==null&&cancel)cancel(handle);handle=null;last=null;accumulated=0;onState(state());};
 const tick=now=>{if(disposed||!running)return;handle=null;if(last!==null)accumulated+=(now-last)*speed;last=now;const duration=reducedMotion?Math.max(interval,450):interval;const previousStep=step;while(accumulated>=duration&&step<getMax()&&(!reducedMotion||step===previousStep)){step++;accumulated-=duration;}if(step!==previousStep){if(reducedMotion)accumulated=0;emit();}if(step>=getMax())stop();else handle=request(tick);};
 return {state,play(){if(disposed||running||!request)return;if(step>=getMax())step=0;running=true;last=null;accumulated=0;emit();handle=request(tick);},pause:stop,motion(value){reducedMotion=Boolean(value);stop();},seek(next){if(disposed)return;stop();step=Math.max(0,Math.min(getMax(),Math.round(Number(next)||0)));emit();},next(){this.seek(step+1);},previous(){this.seek(step-1);},speed(value){const n=Number(value);if([.5,1,2].includes(n))speed=n;onState(state());},reset(){this.seek(0);},dispose(){if(disposed)return;stop();disposed=true;}};
}
export function playbackMarkup(prefix = 'lab', { extraSettings, settingsLabel = '播放速度与重置' } = {}) {
 const reset = '<button type="button" data-playback="reset">↺ 重播</button>';
 const speed = `<label class="lab-speed" for="${prefix}-speed">速度<select id="${prefix}-speed" data-playback-speed><option value="0.5">0.5×</option><option value="1" selected>1×</option><option value="2">2×</option></select></label>`;
 const track = `<label class="lab-timeline-track" for="${prefix}-timeline"><span>进度 <output data-playback-position>0</output></span><input id="${prefix}-timeline" data-playback-range type="range" min="0" max="100" value="0" step="1"></label>`;
 const transport = '<button type="button" data-playback="play" class="primary" aria-pressed="false"><span aria-hidden="true">▶</span> 播放</button>'
   + '<button type="button" data-playback="previous" aria-label="实验上一步">上一步</button>'
   + '<button type="button" data-playback="next" aria-label="实验下一步">下一步</button>';
 const steps = extraSettings === undefined ? reset + track + speed
   : track + '<details class="lab-timeline-settings"><summary>' + settingsLabel + '</summary><div>' + reset + speed + extraSettings + '</div></details>';
 return '<div class="lab-timeline" role="group" aria-label="实验播放控制">' + transport + steps + '</div>';
}
export function bindPlayback(root,options){
 const q=s=>root.querySelector(s),api=createPlayback({...options,onState:s=>{const play=q('[data-playback="play"]');if(!play)return;play.innerHTML=s.running?'Ⅱ 暂停':'▶ 播放';play.setAttribute('aria-pressed',String(s.running));q('[data-playback="previous"]').disabled=s.step===0;q('[data-playback="next"]').disabled=s.step===s.total;q('[data-playback-range]').max=s.total;q('[data-playback-range]').value=s.step;q('[data-playback-position]').textContent=`${s.step} / ${s.total}`;options.onState?.(s);}});
 const click=e=>{const action=e.target.closest('[data-playback]')?.dataset.playback;if(!action)return;if(action==='play')api.state().running?api.pause():api.play();else api[action]?.();};
 const input=e=>{if(e.target.matches('[data-playback-range]'))api.seek(e.target.value);};
 const change=e=>{if(e.target.matches('[data-playback-speed]'))api.speed(e.target.value);};
 const owner=globalThis.document,media=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
 const visibility=()=>{if(owner?.visibilityState==='hidden')api.pause();};
 const motion=event=>{const next=event.matches||Boolean(owner?.body?.classList?.contains('reduce-motion'));if(api.state().reducedMotion!==next)api.motion(next);};
 owner?.addEventListener?.('visibilitychange',visibility);media?.addEventListener?.('change',motion);
 const observer=globalThis.MutationObserver&&owner?.body?new globalThis.MutationObserver(()=>motion({matches:media?.matches||false})):null;
 observer?.observe(owner.body,{attributes:true,attributeFilter:['class']});
 root.addEventListener('click',click);root.addEventListener('input',input);root.addEventListener('change',change);
 api.seek(options.initialStep||0);return{...api,dispose(){api.dispose();owner?.removeEventListener?.('visibilitychange',visibility);media?.removeEventListener?.('change',motion);observer?.disconnect();root.removeEventListener('click',click);root.removeEventListener('input',input);root.removeEventListener('change',change);}};
}
