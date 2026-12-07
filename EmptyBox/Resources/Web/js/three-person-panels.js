/* Scene settings use the existing panel and canonical storage; no duplicate model or voice settings. */
(() => {'use strict';
 function create({panel,button,notice,session}){
  function wardrobe(){const body=panel('表情与服装'),intro=document.createElement('p');intro.textContent='只影响修罗场。表情可跟随角色回复，也可手动选择；服装使用已有原图。';body.append(intro);
   const labels={auto:'跟随回复',neutral:'平静',smile:'微笑',happy:'开心',angry:'生气',sad:'难过',shy:'害羞',worried:'担心',thinking:'思考',surprised:'惊讶',loving:'温柔',fun:'坏笑'};
   for(const cid of ['load','zuo','lin']){const section=document.createElement('section');section.className='tp-wardrobe-section';const title=document.createElement('h3');title.textContent=ThreePersonServices.CAST[cid].name;section.append(title);
    const outfits=document.createElement('div');outfits.className='tp-outfit-options';
    for(const item of ThreePersonActors.catalog[cid]){const pick=button(item.name,async()=>{pick.disabled=true;try{await ThreePersonActors.outfit(cid,item.id);refresh();notice('已更换'+title.textContent+'的服装');}finally{pick.disabled=false;}}),preview=document.createElement('img');preview.src=item.folder+item.moods.neutral.closed+'.webp';preview.alt='';preview.loading='lazy';pick.prepend(preview);pick.dataset.outfit=item.id;outfits.append(pick);}section.append(outfits);
    const label=document.createElement('label');label.textContent='表情';const select=document.createElement('select');select.setAttribute('aria-label',title.textContent+'表情');for(const [id,name]of Object.entries(labels)){const opt=document.createElement('option');opt.value=id;opt.textContent=name;select.append(opt);}select.value=ThreePersonStore.read().expressions?.[cid]||'auto';select.onchange=()=>ThreePersonActors.expression(cid,select.value).catch(e=>notice(e.message));label.append(select);section.append(label);body.append(section);
    function refresh(){for(const pick of outfits.children)pick.setAttribute('aria-pressed',String(pick.dataset.outfit===ThreePersonActors.selected(cid).id));}refresh();
   }
  }
  function reading(){const body=panel('分句阅读'),info=document.createElement('p');info.textContent='完整回复保留在历史里。文字模式逐句阅读；开启配音时跟随实际播放句子，不因预取提前翻句。手动模式使用“下一句”，配音模式仍按播放进度。';body.append(info);const state=ThreePersonStore.read().reading;
   const mode=document.createElement('select');mode.setAttribute('aria-label','分句阅读方式');for(const [id,name]of [['auto','自动逐句'],['manual','手动下一句']]){const opt=document.createElement('option');opt.value=id;opt.textContent=name;mode.append(opt);}mode.value=state.mode;
   const speed=document.createElement('select');speed.setAttribute('aria-label','文字阅读速度');for(const [id,name]of [[.65,'慢一些'],[1,'标准'],[1.5,'快一些']]){const opt=document.createElement('option');opt.value=String(id);opt.textContent=name;speed.append(opt);}speed.value=String(state.speed);
   const l1=document.createElement('label'),l2=document.createElement('label');l1.textContent='文字推进方式';l2.textContent='文字自动阅读速度';l1.append(mode);l2.append(speed);body.append(l1,l2,button('保存阅读设置',()=>{ThreePersonStore.reading(mode.value,Number(speed.value));notice('阅读设置已保存，下一句生效。');}));
  }
  function memory(){const body=panel('独立公共记忆'),info=document.createElement('p');info.textContent='三人共同知道的公开事实与约定。只使用本场公开对话整理；不读取私聊原文，也不写入三个人的私聊记忆。可编辑、保存、清空，跨场次保留。';body.append(info);
   const editor=document.createElement('textarea');editor.id='tp-public-memory';editor.maxLength=2200;editor.rows=8;editor.setAttribute('aria-label','修罗场公共记忆');editor.value=ThreePersonStore.read().publicMemory.text;body.append(editor);
   const status=document.createElement('p');status.setAttribute('role','status');status.id='tp-memory-status';body.append(status);
   const save=button('保存公共记忆',()=>{ThreePersonStore.memory(editor.value);status.textContent='公共记忆已保存，仅用于修罗场。';});
   const summarize=button('根据本场公开对话整理',async()=>{summarize.disabled=true;save.disabled=true;status.textContent='正在整理公开对话，完成后可检查再保存。';try{const text=await ThreePersonServices.summarize(session().data.messages);if(!body.isConnected)return;editor.value=text;status.textContent='已生成草稿，请检查后点“保存公共记忆”。';}catch(e){if(body.isConnected)status.textContent=e.message;}finally{summarize.disabled=false;save.disabled=false;}});
   const clear=button('清空公共记忆',()=>{ThreePersonServices.cancel();ThreePersonStore.memory('');editor.value='';status.textContent='公共记忆已清空，原私聊与聊天记录保持不变。';});body.append(save,summarize,clear);
  }
  return Object.freeze({wardrobe,reading,memory});
 }
 window.ThreePersonPanels=Object.freeze({create});
})();
