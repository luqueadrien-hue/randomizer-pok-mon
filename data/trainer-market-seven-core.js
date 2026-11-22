'use strict';
// Pure reducer: call buy() inside a Firebase transaction on the ENTIRE market node.
// This does not replace Firebase authorization or server-side offer verification.
const RANKS=Object.freeze({1:200,2:350,3:500,4:650,5:700,6:800,7:1000});
const BUDGETS=[1500,3000,4500,6500,'unlimited'];
const identity=p=>String(p.speciesId)+':'+(p.formId||'default');
function createMarket(offers,budget=3000,gameId='sv'){
 if(!BUDGETS.includes(budget))throw Error('Budget non autorisé');
 if(!Array.isArray(offers)||!offers.length)throw Error('Offres absentes');
 const ids=new Set();
 const safe=offers.map(o=>{
  if(!o||!Number.isInteger(o.speciesId)||o.speciesId<1||!RANKS[o.rank]||typeof o.formId!=='string'||!o.sourceUrl||!o.verified)throw Error('Offre non vérifiée');
  if(typeof o.id!=='string'||!o.id||ids.has(o.id))throw Error('Identifiant dupliqué');
  ids.add(o.id);
  return {id:o.id,speciesId:o.speciesId,formId:o.formId,rank:o.rank,sourceUrl:o.sourceUrl};
 });
 return {version:1,gameId,budget,offers:safe,players:{'1':{purchases:[]},'2':{purchases:[]}},sold:{}};
}
function buy(state,seat,offerId){
 if(!state||state.version!==1||![1,2].includes(seat)||typeof offerId!=='string')throw Error('Achat invalide');
 const offer=state.offers.find(o=>o.id===offerId);
 if(!offer||!RANKS[offer.rank])throw Error('Offre inconnue');
 const player=state.players?.[seat];
 if(!player||!Array.isArray(player.purchases)||player.purchases.length>=6)throw Error('Limite de six Pokémon');
 const key=identity(offer);
 if(state.sold?.[key])throw Error('Espèce ou forme déjà vendue');
 const spent=player.purchases.reduce((sum,id)=>{
  const p=state.offers.find(o=>o.id===id);
  if(!p||!RANKS[p.rank]||state.sold?.[identity(p)]!==seat)throw Error('Historique incohérent');
  return sum+RANKS[p.rank];
 },0);
 if(state.budget!=='unlimited'&&(!BUDGETS.includes(state.budget)||spent+RANKS[offer.rank]>state.budget))throw Error('Budget insuffisant');
 return {...state,sold:{...state.sold,[key]:seat},players:{...state.players,[seat]:{purchases:[...player.purchases,offerId]}}};
}
const api={RANKS,BUDGETS,identity,createMarket,buy};
if(typeof module!=='undefined')module.exports=api;
if(typeof window!=='undefined')window.TrainerMarketSevenCore=api;
