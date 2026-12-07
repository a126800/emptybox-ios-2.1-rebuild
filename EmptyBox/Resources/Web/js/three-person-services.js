/* Reuse canonical personas, clock, model endpoint and the existing Japanese speech chain. */
(() => {
 'use strict';
 const CAST=Object.freeze({zuo:{name:'左见',asset:'zj',sprite:'assets/chars/zuo/xf_normal.webp',portrait:'assets/chars/zuo/xf_normal.webp'},load:{name:'Load',asset:'load',sprite:'assets/chars/load/normal.webp',portrait:'assets/chars/load/normal.webp'},lin:{name:'林创',asset:'lc',sprite:'assets/chars/lin_side/neutral.webp',portrait:'assets/chars/lin_side/neutral.webp'}});
 let scope=0,playSerial=0,activePlay=null,pipeline=null,preparedMessage=null;
 const request=(action,args={})=>IOSBridge.request(action,args);
 function cancel(){scope++;request('scene.cancel').catch(()=>{});}
 function stopSpeech(){pipeline?.clear();pipeline=null;preparedMessage=null;activePlay=null;request('voice.stop').catch(()=>{});}
 const priorVoice=window.__iosVoiceState;
 window.__iosVoiceState=value=>{priorVoice?.(value);const active=activePlay;if(active&&value.token===active.token&&value.characterId===active.cid ){if(value.state==='playing')active.start();else if(value.state==='stopped')active.stop();}};
 function context(cid,history){
  const c=CHARACTERS[cid];if(!CAST[cid]||!c)throw new Error('缺少角色资料');
  const p=Store.profile(),cp=Store.settings().companionProfile||{},ownMemory=(Store.state.memories?.[cid]||[]).slice(-40).map(m=>String(m.t||'')).join('\n').slice(-5000);
  const persona=PersonaLibrary.resolve(cid,[c.identity,...(c.personality||[]),...(c.style||[]),...(c.examples||[])].join('\n'));
  const system=[
   '你只扮演「'+CAST[cid].name+'」，稳定角色 ID 是 '+cid+'。三人同处一个场景，其他人为 Load、左见、林创，玩家也在场。',
   '【当前实际应用人设】',persona,'【世界背景】',...(WORLD.summary||[]),
   '【仅属于你的既有事实】',...(c.memories||[]),'【仅供你本人理解，禁止向其他角色透露、复述或引用的私密长期记忆】',ownMemory,
   '人设定义身份；记忆提供事实；公开历史提供当下话题。其他人不知道你的私聊，不许以私密内容发起公共话题。只回应公开内容。',
   '【统一个人资料】',JSON.stringify({callUser:p.names?.[cid]||c.callUser||'你',birthday:cp.birthday||'',preferences:p.prefs||[],...(cid==='load'?{loadFavorites:cp.loadFavorites||{}}:{})}),ConversationClock.context(),
   '【当前场景】'+(window.ThreePersonBackgrounds?.builtins.find(x=>x.id===ThreePersonStore.read().background)?.name||'自定义场景')+'。背景只提供场景地点与画面，绝不更改真实设备时间；本功能未开启剧情时间。',
   '紧接公开历史最后一句自然接话，可回应其他人的观点、调侃、吃醋、争执、关心或和解，不重复自我介绍、开场问候或强行争吵。',
   '本次仅允许你本人说话，不替其他角色或玩家回答，不输出姓名前缀、翻译说明、Markdown 或接口字段作为台词。回复 1～4 句，可分段。',
   '严格输出一个 JSON 对象：{"characterId":"'+cid+'","text":"你的中文台词"}。characterId 必须精确匹配，不输出其他字符。'].join('\n');
  let size=0;const recent=[];for(const m of history.slice(-24).reverse()){const content=JSON.stringify(m.role==='user'?{speaker:'玩家',target:m.target,text:m.text}:{speaker:CAST[m.characterId]?.name,characterId:m.characterId,text:m.text});if(size+content.length>18000)break;size+=content.length;recent.unshift({role:'user',content});}
  return[{role:'system',content:system},...recent,{role:'user',content:'现在仅由 '+CAST[cid].name+' 接续上文。'+(history.length?'回应公开历史最后一句，不重复前文。':'自然开启一个可以三人接着聊的日常话题。')}];
 }
 async function generate(cid,history){
  const settings=Store.settings(),key=ModelAPI.cleanKey(settings.key);if(!key)throw new Error('请先在现有设置中配置模型接口与 Key；本场不会用固定台词冒充 AI。');
  const raw=await NativeHttp.post(ModelAPI.url(settings.base),JSON.stringify({'Content-Type':'application/json',Authorization:'Bearer '+key}),JSON.stringify({model:settings.model,messages:context(cid,history),temperature:.85,max_tokens:900}),{scope:'three-person'});
  let body;try{body=JSON.parse(raw);}catch(_){throw new Error('模型接口返回了非 JSON 响应，请检查接口。');}if(body.error)throw new Error(String(body.error.message||'聊天请求失败').slice(0,240));
  const rawText=String(body.choices?.[0]?.message?.content||'').trim().replace(/^\x60\x60\x60(?:json)?\s*|\s*\x60\x60\x60$/g,'');let result;try{result=JSON.parse(rawText);}catch(_){throw new Error('模型未按单角色格式返回，请重试本步骤。');}
  if(result.characterId!==cid||typeof result.text!=='string')throw new Error('模型返回角色不匹配，已拦截串台；请重试。');
  const text=result.text.trim();if(!text||text.length>2400||/(?:^|\n)\s*(?:【(?:Load|左见|林创)】|(?:Load|左见|林创)\s*[:：])/i.test(text)||/\[(?:emotion|action|scene)[:：]/i.test(text))throw new Error('台词包含无效标签、多人发言或超出长度，请重试。');return text;
 }
 async function speak(message,epoch,onStart,onStop){
  const run=scope,s=Store.settings();if(!ModelAPI.cleanKey(s.minimaxKey))throw new Error('MiniMax 未配置；文字已保存，可重试配音或继续文字模式。');
  const services=UnifiedUI.speechServices;
  if(preparedMessage?.id!==message.id){
  pipeline=SpeechPipeline.create({translate:text=>services.translate(text,{scope:'three-person'}),synthesize:(cid,text)=>services.synthesize(cid,text,{scope:'three-person',perCharacter:true}),
   play:async(audio,cid)=>{if(run!==scope)return;const token='three-'+(++playSerial)+'-'+epoch;activePlay={token,cid,start:onStart,stop:onStop};try{const result=await request('voice.play',{data:audio.data,characterId:cid,token,scene:true});if(result?.cancelled&&run===scope)throw new Error('音频已中断；可重试或继续文字模式。');}finally{if(activePlay?.token===token)activePlay=null;}},limit:4,resumable:true});
  const lines=message.text.match(/[^。！？!?\n]+[。！？!?]?/g)?.map(x=>x.trim()).filter(Boolean)||[message.text];
  preparedMessage={id:message.id,job:pipeline.prepare(message.characterId,lines,JSON.stringify([s.base,s.model,s.key,s.minimaxKey,s.minimaxRegion,s.companionProfile?.voices]))};}
  await preparedMessage.job.play();
 }
 window.ThreePersonServices=Object.freeze({CAST,generate,speak,cancel,stopSpeech,context,voiceEnabled:()=>Store.settings().voiceEnabled===true});
})();
