/* Deterministic four-player Ludo rules. Storage/UI/AI are deliberately outside this module. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LudoEngine=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const PLAYERS=Object.freeze(['you','load','zuo','lin']);
 const NAMES=Object.freeze({you:'你',load:'Load',zuo:'左见',lin:'林创'});
 const OFFSETS=Object.freeze({you:0,load:13,zuo:26,lin:39});
 const SAFE=Object.freeze([0,8,13,21,26,34,39,47]);
 const FINISH=56,MAX_EXTRA=3;
 const clone=x=>JSON.parse(JSON.stringify(x));
 const initial=(archives=[])=>({version:1,id:'ludo-'+(crypto.randomUUID?crypto.randomUUID():Date.now()),createdAt:Date.now(),players:PLAYERS.map(id=>({id,name:NAMES[id],tokens:[-1,-1,-1,-1]})),turn:0,dice:null,extra:0,phase:'roll',winner:null,archives:clone(archives),log:[],messages:[],updatedAt:Date.now()});
 function player(g,id){return g.players.find(p=>p.id===id);}
 function routePosition(id,progress){return progress<0||progress>=52?null:(OFFSETS[id]+progress)%52;}
 function goalLanePosition(id,progress){return progress<52||progress>FINISH?null:{id,step:progress-51};}
 function legal(g,id,dice=g.dice){const p=player(g,id);if(!p||!Number.isInteger(dice)||dice<1||dice>6)return[];return p.tokens.map((pos,i)=>{if(pos===FINISH)return false;if(pos===-1)return dice===6;if(pos+dice>FINISH)return false;return true;}).map((ok,i)=>ok?i:null).filter(i=>i!==null);}
 function assertTurn(g,id){if(g.paused)throw Error('棋局已暂停');if(g.phase!=='roll'&&g.phase!=='choose')throw Error('当前不是掷骰阶段');if(g.players[g.turn].id!==id)throw Error('还没轮到'+NAMES[id]);}
 function roll(g,id,value){const next=clone(g);assertTurn(next,id);if(next.phase!=='roll')throw Error('请先完成本次走棋');const dice=value===undefined?1+Math.floor(Math.random()*6):Number(value);if(!Number.isInteger(dice)||dice<1||dice>6)throw Error('骰子点数无效');next.dice=dice;next.lastDice=dice;const moves=legal(next,id,dice);next.phase=moves.length?'choose':'advance';next.log.push({type:'roll',player:id,dice,at:Date.now()});if(!moves.length)advance(next);return next;}
 function move(g,id,index){const next=clone(g);if(next.phase!=='choose')throw Error('当前没有可移动棋子');assertTurn(next,id);if(!legal(next,id,next.dice).includes(index))throw Error('这枚棋子不能按当前点数移动');const p=player(next,id),before=p.tokens[index];p.tokens[index]=before===-1?0:before+next.dice;const landed=routePosition(id,p.tokens[index]);let captured=[];if(landed!==null&&!SAFE.includes(landed)){for(const other of next.players)if(other.id!==id)other.tokens=other.tokens.map((pos,i)=>{if(routePosition(other.id,pos)===landed){captured.push({player:other.id,index:i});return -1;}return pos;});}next.log.push({type:'move',player:id,index,from:before,to:p.tokens[index],landed,captured,at:Date.now()});if(p.tokens.every(x=>x===FINISH)){next.winner=id;next.phase='finished';next.log.push({type:'win',player:id,at:Date.now()});return next;}if(next.dice===6&&next.extra<MAX_EXTRA){next.extra++;next.phase='roll';next.log.push({type:'extra',player:id,at:Date.now()});}else advance(next);return next;}
 function advance(g){g.dice=null;g.extra=0;g.turn=(g.turn+1)%g.players.length;g.phase='roll';return g;}
 function event(g){return g.log[g.log.length-1]||null;}
 function legalMoves(g){return g.phase==='choose'?legal(g,g.players[g.turn].id,g.dice):[];}
 return Object.freeze({PLAYERS,NAMES,SAFE,FINISH,MAX_EXTRA,initial,clone,player,routePosition,goalLanePosition,legal,legalMoves,roll,move,advance,event});
});
