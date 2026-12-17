/* Independent ludo namespace in the canonical local state. */
(()=>{'use strict';const key='ludoGame';const read=()=>Store.state[key]||null;const write=g=>{Store.state[key]=JSON.parse(JSON.stringify(g));if(Store.flush)Store.flush();else Store.touch();return g;};window.LudoStore=Object.freeze({read,write,clear:()=>{delete Store.state[key];if(Store.flush)Store.flush();}});})();
