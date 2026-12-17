// Anonymous collector for the Raad maar raak GA4 property. No Sheets or Drive access.
const GA_STREAM = 'G-WB91RPWCDS';
const GA_ENDPOINT = 'https://region1.google-analytics.com';
const GA_ZONE = 'Europe/Amsterdam';
const ROUND_NAMES = {cut:'Eerlijk delen', balance:'In balans', scale:'Op de wip', water:'Tot de rand', jar:'Potje raden'};
const SIMPLE = {visit:['dagbezoek','daily_visitors'], player:['spel_gestart','daily_players'], copy_text:['uitslag_gekopieerd','copies_text'], copy_image:['scorekaart_gekopieerd','copies_image'], download:['scorekaart_download','downloads']};
function json(value) { return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON); }
function dayNow() { return Utilities.formatDate(new Date(), GA_ZONE, 'yyyy-MM-dd'); }
function doGet(e) {
  if (!e || e.parameter.action !== 'ticket') return json({service:'Raad maar raak GA4',version:1});
  const lock=LockService.getScriptLock();if(!lock.tryLock(4000))return json({busy:true});
  try {
    const cache=CacheService.getScriptCache(),minute='issued-'+Math.floor(Date.now()/60000);
    const issued=Number(cache.get(minute)||0);if(issued>=90)return json({busy:true});
    const code=Utilities.getUuid();cache.put(minute,String(issued+1),90);
    cache.put('ticket-'+code,'ready',300);return json({ticket:code});
  } finally {lock.releaseLock();}
}
function validInt(n,min,max) { return Number.isInteger(n) && n >= min && n <= max; }
function matchesKeys(p, keys) { return Object.keys(p).sort().join(',') === keys.split(',').sort().join(','); }
function metricBucket(p) {
  if (!p || typeof p !== 'object' || p.day !== dayNow()) return null;
  if (Object.prototype.hasOwnProperty.call(SIMPLE,p.kind) && matchesKeys(p,'day,kind')) return [p.day,p.kind];
  if (p.kind === 'finish' && matchesKeys(p,'day,kind,total') && validInt(p.total,0,5000)) return [p.day,'finish',p.total];
  if (p.kind !== 'round' || !Object.prototype.hasOwnProperty.call(ROUND_NAMES,p.round) || !validInt(p.score,0,1000)) return null;
  if (p.round === 'balance') return matchesKeys(p,'day,kind,round,score') ? [p.day,'round',p.round,p.score] : null;
  if (!matchesKeys(p,'day,kind,round,score,guess,target')) return null;
  const min = ['scale','jar'].includes(p.round) ? 1 : 0;
  const max = {cut:500,scale:140,water:1000,jar:120}[p.round];
  if (!validInt(p.guess,min,max) || !validInt(p.target,min,max)) return null;
  const score = p.round === 'cut' ? 2*p.guess : p.round === 'water' ? Math.max(0,1000-2*Math.abs(p.guess-p.target)) : Math.max(0,Math.round(1000-10*(100*Math.abs(p.guess-p.target)/p.target)));
  if (p.round === 'cut' && p.target !== 500 || p.score !== score) return null;
  return [p.day,'round',p.round,p.score,p.guess,p.target];
}
function doPost(e) {
  if (!e || !e.postData || e.postData.contents.length>512) return json({ok:false});
  let body;try {body=JSON.parse(e.postData.contents);} catch (_) {return json({ok:false});}
  if (!body || !matchesKeys(body,'ticket,metric') || !/^[a-f0-9-]{36}$/i.test(body.ticket)) return json({ok:false});
  const bucket=metricBucket(body.metric);if (!bucket) return json({ok:false});
  const key='q|'+bucket.join('|'), ticket='ticket-'+body.ticket;
  const cache=CacheService.getScriptCache(),lock=LockService.getScriptLock();lock.waitLock(10000);
  try {
    const state=cache.get(ticket);
    if (state!=='ready') return json({ok:state==='used'});
    cache.put(ticket,'used',300);
    const props=PropertiesService.getScriptProperties();
    const old=props.getProperty(key);
    if(old===null && props.getKeys().length>=1800)return json({ok:false});
    props.setProperty(key,String(Number(old||0)+1));
  } finally {lock.releaseLock();}
  return json({ok:true});
}
function reportEvent(key,count) {
  const [,day,kind,roundOrScore,score,guess,target]=key.split('|');
  const params={game_day:day};
  if (kind==='finish') return {name:'dagspel_voltooid',params:{...params,daily_finishes:count,score_value:roundOrScore,score_sum:Number(roundOrScore)*count}};
  if (kind==='round') {
    Object.assign(params,{round_name:ROUND_NAMES[roundOrScore],round_guesses:count,score_value:score,score_sum:Number(score)*count});
    if(guess!==undefined) Object.assign(params,{guess_value:guess,target_value:target,guess_direction:Number(guess)===Number(target)?'precies':Number(guess)>Number(target)?'te hoog':'te laag'});
    return {name:'ronde_bevestigd',params};
  }
  const [name,parameter]=SIMPLE[kind];params[parameter]=count;return {name,params};
}
function sendToGoogle(events,validate) {
  const secret=PropertiesService.getScriptProperties().getProperty('GA_API_SECRET');
  if(!secret) throw Error('GA4-koppeling mist de private sleutel.');
  // One fixed endpoint identity for every batch, never a browser or player identifier.
  const payload={client_id:'1.1',consent:{ad_user_data:'DENIED',ad_personalization:'DENIED'},events};
  if(validate)payload.validation_behavior='ENFORCE_RECOMMENDATIONS';
  let reply;
  try {reply=UrlFetchApp.fetch(GA_ENDPOINT+(validate?'/debug':'')+'/mp/collect?measurement_id='+GA_STREAM+'&api_secret='+encodeURIComponent(secret),{method:'post',contentType:'application/json',payload:JSON.stringify(payload),muteHttpExceptions:true,followRedirects:false});} catch (_) {throw Error('Geen ontvangstbevestiging van GA4.');}
  if(reply.getResponseCode()<200 || reply.getResponseCode()>=300)throw Error('GA4 HTTP '+reply.getResponseCode());
  if(validate && JSON.parse(reply.getContentText()).validationMessages.length)throw Error('GA4 heeft de meetstructuur afgekeurd.');
}
function exportTotals() {
  const lock=LockService.getScriptLock(),props=PropertiesService.getScriptProperties();
  // Keep the lock across delivery so overlapping timer runs cannot export the same bucket.
  if(!lock.tryLock(5000))return;
  try {
    const values=props.getProperties();
    for(const k of Object.keys(values))if(k.startsWith('review-')&&Number(k.split('-')[1])<Date.now()-7*86400000)props.deleteProperty(k);
    const keys=Object.keys(values).filter(k=>k.startsWith('q|')).sort().slice(0,100);
    for(let i=0;i<keys.length;i+=25){
      const batch=keys.slice(i,i+25);const events=batch.map(k=>reportEvent(k,Number(values[k])));
      // On an ambiguous send, retain the batch separately for owner inspection rather than double count.
      const review='review-'+Date.now()+'-'+i;props.setProperty(review,JSON.stringify(batch.map(k=>[k,values[k]])));
      batch.forEach(k=>props.deleteProperty(k));sendToGoogle(events,false);props.deleteProperty(review);
    }
  } finally {lock.releaseLock();}
}
function verifyAndStart() {
  const day=dayNow(),probe=[{name:'technische_controle',params:{game_day:day}}];
  const examples=[reportEvent('q|'+day+'|visit',1),reportEvent('q|'+day+'|round|jar|950|38|40',2),reportEvent('q|'+day+'|finish|4000',1),...probe];
  sendToGoogle(examples,true);
  if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='exportTotals'))ScriptApp.newTrigger('exportTotals').timeBased().everyMinutes(5).create();
  sendToGoogle(probe,false);console.info('Gevalideerd. Vijfminutentimer en technische meting gestart.');
}
