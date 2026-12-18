/* Independent, validated Ludo namespace in canonical on-device state. */
(()=>{'use strict';const key='ludoGame',ids=['you','load','zuo','lin'],phases=['roll','choose','finished'];const clone=x=>JSON.parse(JSON.stringify(x));
 function validate(g){if(!g||g.version!==1||typeof g.id!=='string'||!Array.isArray(g.players)||g.players.length!==4||!ids.every((id,i)=>g.players[i]?.id===id&&Array.isArray(g.players[i].tokens)&&g.players[i].tokens.length===4&&g.players[i].tokens.every(p=>Number.isInteger(p)&&p>=-1&&p<=56))||!phases.includes(g.phase)||!Number.isInteger(g.turn)||g.turn<0||g.turn>3||!Array.isArray(g.log)||!Array.isArray(g.messages)||!Array.isArray(g.archives))throw Error('飞行棋存档格式无效，原有存档未覆盖。');return g;}
 const read=()=>{const g=Store.state[key];return g?clone(validate(g)):null;};
 const write=g=>{const safe=clone(validate(g));safe.updatedAt=Date.now();const previous=Store.state[key];Store.state[key]=safe;try{if(Store.flush)Store.flush();else Store.touch();return safe;}catch(error){if(previous===undefined)delete Store.state[key];else Store.state[key]=previous;throw error;}};
 window.LudoStore=Object.freeze({read,write,clear:()=>{delete Store.state[key];if(Store.flush)Store.flush();}});
})();
