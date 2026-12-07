/* Independent namespace in the existing canonical backup. Never writes private/group chats. */
(() => {
 'use strict';
 const clone=x=>JSON.parse(JSON.stringify(x));
 function read(){const raw=Store.state.threePersonScene;const value=raw?.version===1?clone(raw):{version:1,background:'sakura',current:null,archives:[]};value.outfits=value.outfits||{};value.reading={mode:'auto',speed:1,...value.reading};value.publicMemory={text:'',updatedAt:null,...value.publicMemory};return value;}
 function write(value){const next={...Store.state,threePersonScene:clone(value)};try{localStorage.setItem('emptybox.daily.v3',JSON.stringify(next));}catch(_){throw new Error('设备存储空间不足，场景未保存；原记录仍然保留。');}Store.state.threePersonScene=clone(value);Store.touch();}
 function open(){const scene=read();if(!scene.current||scene.current.endedAt){if(scene.current)scene.archives=[scene.current,...scene.archives].slice(0,4);scene.current={id:'three-'+crypto.randomUUID(),createdAt:Date.now(),messages:[],autoCount:0,draft:'',target:'all'};write(scene);}return scene.current;}
 function save(session){const scene=read();scene.current=clone(session);write(scene);}
 function background(id){const scene=read();scene.background=id;write(scene);}
 function outfit(cid,id){if(!['load','zuo','lin'].includes(cid))throw Error('角色无效');const state=read();state.outfits[cid]=id;write(state);}
 function reading(mode,speed=1){if(!['auto','manual'].includes(mode))throw Error('阅读方式无效');const state=read();state.reading={mode,speed:Math.max(.5,Math.min(2,Number(speed)||1))};write(state);}
 function memory(text){text=String(text||'').trim();if(text.length>2200)throw Error('公共记忆最多2200字。');const state=read();state.publicMemory={text,updatedAt:Date.now()};write(state);return state.publicMemory;}
 window.ThreePersonStore=Object.freeze({read,write,open,save,background,outfit,reading,memory});
})();
