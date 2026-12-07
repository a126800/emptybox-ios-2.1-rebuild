/* Pure bounded scheduler; production adapters are injected, never canned dialogue. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ThreePersonSession=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const IDS=Object.freeze(['zuo','load','lin']);
 class Session {
  constructor(deps,data){this.d=deps;this.data=data;this.state='idle';this.queue=[];this.epoch=0;this.running=null;this.typing=false;this.speaker=null;this.failure=null;this.autoCount=data.autoCount||0;this.auto=false;this.voiceOff=false;this.sequence=0;this.timer=null;this.wake=null;this.notify();}
  notify(){this.d.change?.(this.snapshot());}
  snapshot(){return{state:this.state,queue:[...this.queue],speaker:this.speaker,failure:this.failure?{step:this.failure.step,message:this.failure.error.message}:null,autoCount:this.autoCount,typing:this.typing,voiceOff:this.voiceOff};}
  setState(value){this.state=value;this.notify();}
  save(){this.data.autoCount=this.autoCount;this.d.save(this.data);}
  append(message){if(this.data.messages.length>=300)throw new Error('本场已达 300 条，请结束后开启新场景；记录会保留。');this.data.messages.push(message);try{this.save();}catch(e){this.data.messages.pop();throw e;}this.d.message?.(message);}
  invalidate(){this.epoch++;this.d.cancel?.();this.d.stopSpeech?.();if(this.timer)clearTimeout(this.timer);this.timer=null;if(this.wake)this.wake();this.wake=null;this.speaker=null;this.notify();}
  active(token){return token===this.epoch&&this.state!=='ended';}
  async wait(ms,token){if(!this.active(token))return;await new Promise(resolve=>{this.wake=resolve;this.timer=setTimeout(resolve,ms);});this.timer=null;this.wake=null;}
  begin(){if(this.state==='ended'||['generating','waiting','playing'].includes(this.state))return;if(!this.queue.length){const remaining=30-this.autoCount;if(remaining<=0){this.d.notice?.('本场自主对话已达 10 轮上限，请结束后开启新场景。');return;}this.auto=true;this.queue=Array.from({length:Math.min(9,remaining)},(_,i)=>['load','zuo','lin'][i%3]);}this.failure=null;this.setState('idle');this.kick();}
  kick(){if(this.running||this.typing||!this.queue.length||['paused','failed','ended'].includes(this.state))return;const token=this.epoch;const task=this.drive(token);this.running=task;task.finally(()=>{if(this.running===task)this.running=null;this.kick();}).catch(()=>{});}
  async drive(token){
   while(this.active(token)&&this.queue.length&&!this.typing&&!['paused','failed'].includes(this.state)){
    const cid=this.queue[0];let message;
    try{this.setState('generating');const text=await this.d.generate(cid,this.data.messages,token);if(!this.active(token))return;message={id:this.data.id+'-'+Date.now()+'-'+(++this.sequence),role:'character',characterId:cid,text,ts:Date.now()};this.append(message);this.queue.shift();if(this.auto){this.autoCount++;this.save();}}
    catch(error){if(!this.active(token))return;this.failure={step:'generate',error,cid};this.setState('failed');return;}
    try{await this.present(message,token);}catch(error){if(!this.active(token))return;this.speaker=null;this.failure={step:'speech',error,message};this.setState('failed');return;}
    if(!this.active(token))return;this.speaker=null;this.notify();
   }
   if(this.active(token)&&!['paused','failed','ended'].includes(this.state))this.setState(this.typing?'paused':'idle');
  }
  async present(message,token){
   if(!this.voiceOff&&this.d.voiceEnabled()){this.setState('waiting');await this.d.speak(message,token,()=>{if(this.active(token)&&this.state==='waiting'){this.speaker=message.characterId;this.setState('playing');}},()=>{if(this.active(token)&&this.state==='playing'){this.speaker=null;this.setState('waiting');}});}
   else{this.speaker=message.characterId;this.setState('playing');await this.wait(Math.min(14000,Math.max(1800,message.text.length*85)),token);}
  }
  setTyping(value){this.typing=!!value;this.notify();if(!value&&this.state==='idle')this.kick();}
  send(text,target='all'){
   text=String(text||'').trim();if(!text)return false;if(text.length>2000)throw new Error('每次发言最多 2000 字。');if(!IDS.includes(target)&&target!=='all')throw new Error('对话对象无效');if(this.state==='ended')throw new Error('本场已经结束，请重新进入。');if(this.data.messages.length>=297)throw new Error('本场记录接近上限，请结束后开启新场景。');
   this.invalidate();this.auto=false;this.typing=false;this.failure=null;this.append({id:this.data.id+'-user-'+Date.now()+'-'+(++this.sequence),role:'user',target,text,ts:Date.now()});this.queue=target==='all'?['load','zuo','lin']:[target];this.setState('idle');this.kick();return true;
  }
  pause(reason='已暂停；点击继续后再接话'){if(this.state==='ended')return;this.invalidate();this.setState('paused');this.d.notice?.(reason);}
  async retry(){if(this.state!=='failed'||!this.failure)return;const failed=this.failure;this.failure=null;if(failed.step==='generate'){this.setState('idle');this.kick();return;}const token=this.epoch;try{await this.present(failed.message,token);if(!this.active(token))return;this.speaker=null;this.setState('idle');this.kick();}catch(error){if(this.active(token)){this.speaker=null;this.failure={...failed,error};this.setState('failed');}}}
  textMode(){this.voiceOff=true;const failure=this.failure;this.invalidate();if(failure?.step==='speech'){this.failure=failure;this.setState('failed');this.retry();}else{this.failure=null;this.setState('paused');}this.d.notice?.('已切为文字模式。');}
  end(){if(this.state==='ended')return;this.invalidate();this.queue=[];this.data.endedAt=Date.now();this.setState('ended');this.save();}
 }
 return Object.freeze({Session,IDS});
});
