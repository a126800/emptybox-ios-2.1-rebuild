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
   '【三人共同知道的公开记忆】',ThreePersonStore.read().publicMemory?.text||'暂无公共记忆',
   '【当前场景】'+(window.ThreePersonBackgrounds?.builtins.find(x=>x.id===ThreePersonStore.read().background)?.name||'自定义场景')+'。背景只提供场景地点与画面，绝不更改真实设备时间；本功能未开启剧情时间。',
   '紧接公开历史最后一句自然接话，可回应其他人的观点、调侃、吃醋、争执、关心或和解，不重复自我介绍、开场问候或强行争吵。',
   '本次仅允许你本人说话，不替其他角色或玩家回答，不输出姓名前缀、翻译说明、Markdown 或接口字段作为台词。回复 1～4 句，可分段。',
   '严格输出一个 JSON 对象：{"characterId":"'+cid+'","text":"你的中文台词","emotion":"neutral"}。characterId 必须精确匹配。emotion可选neutral/smile/happy/angry/sad/shy/worried/thinking/surprised/loving/fun，只表达你本人的情绪。不要把格式说明写入台词。'].join('\n');
  let size=0;const recent=[];for(const m of history.slice(-24).reverse()){const content=JSON.stringify(m.role==='user'?{speaker:'玩家',target:m.target,text:m.text}:{speaker:CAST[m.characterId]?.name,characterId:m.characterId,text:m.text});if(size+content.length>18000)break;size+=content.length;recent.unshift({role:'user',content});}
  return[{role:'system',content:system},...recent,{role:'user',content:'现在仅由 '+CAST[cid].name+' 接续上文。'+(history.length?'回应公开历史最后一句，不重复前文。':'自然开启一个可以三人接着聊的日常话题。')}];
 }
 async function generate(cid,history){
  const settings=Store.settings(),key=ModelAPI.cleanKey(settings.key);if(!key)throw new Error('请先在现有设置中配置模型接口与 Key；本场不会用固定台词冒充 AI。');
  const raw=await NativeHttp.post(ModelAPI.url(settings.base),JSON.stringify({'Content-Type':'application/json',Authorization:'Bearer '+key}),JSON.stringify({model:settings.model,messages:context(cid,history),temperature:.85,max_tokens:900}),{scope:'three-person'});
  let body;try{body=JSON.parse(raw);}catch(_){throw new Error('模型接口返回了非 JSON 响应，请检查接口。');}if(body.error)throw new Error(String(body.error.message||'聊天请求失败').slice(0,240));
  const content=body.choices?.[0]?.message?.content;
  const rawText=Array.isArray(content)?content.filter(x=>x.type==='text'||x.type==='output_text').map(x=>x.text||'').join(''):content;
  return ThreePersonContent.parse(rawText,cid);
 }
 async function generateGameComment(cid,event,game){
  const run=scope,settings=Store.settings(),key=ModelAPI.cleanKey(settings.key);if(!ModelAPI.cleanKey(settings.base)||!settings.model)throw new Error('请先配置现有模型接口；棋局仍可离线进行。');if(!key)throw new Error('请先配置模型接口；棋局仍可离线进行。');
  if(!CAST[cid]||!CHARACTERS[cid])throw Error('角色映射无效。');
  const c=CAST[cid],p=CHARACTERS[cid],profile=Store.profile(),cp=settings.companionProfile||{},persona=PersonaLibrary.resolve(cid,[p.identity,...(p.personality||[]),...(p.style||[]),...(p.examples||[])].join('\n')),ownMemory=(Store.state.memories?.[cid]||[]).slice(-24).map(x=>String(x.t||'')).join('\n').slice(-2500);
  const publicConversation=(game.messages||[]).slice(-12).map(item=>String(item.text||'').slice(0,500)).join('\n');
  const prompt='你只扮演「'+c.name+'」，稳定角色 ID 为 '+cid+'。当前实际人设与语言风格：'+persona+'。你私有且仅供自己理解的记忆：'+ownMemory+'。玩家称呼：'+(profile.names?.[cid]||p.callUser||'你')+'；玩家资料：'+JSON.stringify({birthday:cp.birthday||'',preferences:profile.prefs||[]})+'。以下是本局所有人可见的最近对话：'+publicConversation+'。只能评论已经结算的飞行棋事件，不能改变棋局或声称未发生的动作。事件：'+JSON.stringify(event)+'。当前公开棋子位置：'+JSON.stringify(game.players.map(x=>({id:x.id,tokens:x.tokens})))+'。仅输出JSON：{"characterId":"'+cid+'","text":"1到2句中文评论","emotion":"neutral"}。不得替其他角色说话。';
  const raw=await NativeHttp.post(ModelAPI.url(settings.base),JSON.stringify({'Content-Type':'application/json',Authorization:'Bearer '+key}),JSON.stringify({model:settings.model,messages:[{role:'system',content:prompt}],temperature:.8,max_tokens:260}),{scope:'ludo'});
  if(run!==scope)throw Error('棋局评论已取消。');
  let body;try{body=JSON.parse(raw);}catch(_){throw Error('角色互动接口返回无效。');}if(body.error)throw Error(String(body.error.message||'角色互动失败'));const text=body.choices?.[0]?.message?.content?.trim();if(!text||text.length>1000)throw Error('角色互动没有返回可用内容。');return ThreePersonContent.parse(text,cid);
 }
 async function summarize(history){
  const run=scope,s=Store.settings(),key=ModelAPI.cleanKey(s.key);if(!key)throw Error('请先在原有模型设置中配置接口。');
  const messages=ThreePersonContent.publicMemoryContext(ThreePersonStore.read().publicMemory?.text,history);
  const raw=await NativeHttp.post(ModelAPI.url(s.base),JSON.stringify({'Content-Type':'application/json',Authorization:'Bearer '+key}),JSON.stringify({model:s.model,messages,max_tokens:1500,temperature:.2}),{scope:'three-person'});
  if(run!==scope)throw Error('记忆整理已取消，原记忆保持不变。');
  let body;try{body=JSON.parse(raw);}catch(_){throw Error('记忆接口响应无效。');}if(body.error)throw Error(String(body.error.message||'记忆整理失败'));
  const text=body.choices?.[0]?.message?.content;if(typeof text!=='string'||!text.trim()||text.length>2200)throw Error('记忆摘要为空或超出限制，原记忆保持不变。');return text.trim();
 }
 async function speak(message,epoch,onStart,onStop,onSentence){
  const run=scope,s=Store.settings();if(!ModelAPI.cleanKey(s.minimaxKey))throw new Error('MiniMax 未配置；文字已保存，可重试配音或继续文字模式。');
  const services=UnifiedUI.speechServices;
  if(preparedMessage?.id!==message.id){
  pipeline=SpeechPipeline.create({translate:text=>services.translate(text,{scope:'three-person'}),synthesize:(cid,text)=>services.synthesize(cid,text,{scope:'three-person',perCharacter:true}),
   play:async(audio,cid,line,index)=>{if(run!==scope)return;const token='three-'+(++playSerial)+'-'+epoch;activePlay={token,cid,start:()=>{onSentence?.(line,index);onStart();},stop:onStop};try{const result=await request('voice.play',{data:audio.data,characterId:cid,token,scene:true});if(result?.cancelled&&run===scope)throw new Error('音频已中断；可重试或继续文字模式。');}finally{if(activePlay?.token===token)activePlay=null;}},limit:4,resumable:true});
  const lines=ThreePersonContent.sentences(message.text);
  preparedMessage={id:message.id,job:pipeline.prepare(message.characterId,lines,JSON.stringify([s.base,s.model,s.key,s.minimaxKey,s.minimaxRegion,s.companionProfile?.voices]))};}
  await preparedMessage.job.play();
 }
 window.ThreePersonServices=Object.freeze({CAST,generate,generateGameComment,summarize,speak,cancel,stopSpeech,context,voiceEnabled:()=>Store.settings().voiceEnabled===true});
})();
