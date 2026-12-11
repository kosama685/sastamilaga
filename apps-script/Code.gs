// Version 2 durable intake. Deploy only behind authenticated server-side proxy.
var V2_HEADERS = ['Received','Order ID','Kind','Payload digest','Payload JSON','Payment status','Admin email','Customer email','Admin attempts','Customer attempts','Admin next','Customer next'];
function out(o){return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);}
function props(){return PropertiesService.getScriptProperties();}
function db(){var id=props().getProperty('SPREADSHEET_ID');if(!id)throw Error('Configuration missing');return SpreadsheetApp.openById(id);}
function ledger(){var ss=db(),s=ss.getSheetByName('Intake v2');if(!s){s=ss.insertSheet('Intake v2');s.appendRow(V2_HEADERS);s.setFrozenRows(1);}return s;}
function safe(v){v=String(v==null?'':v);return /^[\s]*[=+@-]/.test(v)?"'"+v:v;}
function digest(v){return Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,v));}
function equal(a,b){a=String(a);b=String(b);var n=a.length^b.length;for(var i=0;i<Math.max(a.length,b.length);i++)n|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return n===0;}
function email(v){return /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v)&&v.length<=254;}
function validateSubmission(p){
 var limits={order_id:64,full_name:120,email:254,phone:40,address:500,city:120,country:100,postal_code:30,notes:2000,message:4000,page:500,order_items:16000,order_total:60,order_subtotal:60,order_delivery:60,payment_method:80,currency:8};
 var q={kind:p.kind==='contact'?'contact':'order'};
 Object.keys(limits).forEach(function(k){var v=p[k];if(v!=null&&typeof v!=='string'&&typeof v!=='number')throw Error('Invalid field');v=String(v==null?'':v).trim();if(v.length>limits[k])throw Error('Field too long');q[k]=v;});
 if(!/^SM-(?:REQ-)?[A-Z0-9-]{4,48}$/.test(q.order_id)||!q.full_name||p._gotcha)throw Error('Invalid request');
 if(q.email&&!email(q.email))throw Error('Invalid email');
 if(q.kind==='contact'){if(!q.email||!q.message)throw Error('Missing contact fields');}
 else if(!q.phone||!q.address||!q.order_items)throw Error('Missing order fields');
 return q;
}
function doGet(){return out({ok:true,service:'sasta-milaga-orders',version:2});}
function doPost(e){
 var lock=LockService.getScriptLock(),held=false;
 try{
  if(!e||!e.postData||e.postData.length>40000)return out({ok:false,error:'invalid_request'});
  var p=/^application\/json/i.test(e.postData.type||'')?JSON.parse(e.postData.contents):e.parameter;
  var token=props().getProperty('ORDER_TOKEN');
  if(!token||token.length<32||!equal(token,p.server_token||''))return out({ok:false,error:'unauthorized'});
  var q;try{q=validateSubmission(p);}catch(x){return out({ok:false,error:'invalid_submission'});}
  var raw=JSON.stringify(q),hash=digest(raw);
  lock.waitLock(20000);held=true;
  var s=ledger(),rows=s.getLastRow(),hit=rows>1?s.getRange(2,2,rows-1,1).createTextFinder(q.order_id).matchEntireCell(true).findNext():null;
  if(hit){var r=s.getRange(hit.getRow(),1,1,V2_HEADERS.length).getValues()[0];if(r[3]!==hash)return out({ok:false,error:'idempotency_conflict'});return receipt(q,r,true);}
  var row=[new Date(),q.order_id,q.kind,hash,raw,q.kind==='order'?'unverified':'not_applicable','pending',q.email&&props().getProperty('CUSTOMER_CONFIRMATION_ENABLED')==='true'?'pending':'disabled',0,0,0,0];
  s.appendRow(row);SpreadsheetApp.flush();return receipt(q,row,false);
 }catch(x){return out({ok:false,error:'temporarily_unavailable'});}finally{if(held)lock.releaseLock();}
}
function receipt(q,r,duplicate){return out({ok:true,received:true,version:2,order_id:q.order_id,duplicate:duplicate,order_status:'received',payment_status:r[5],notification_status:r[6],synchronization_status:'not_configured'});}
function initializeSystem(){ledger();if(!ScriptApp.getProjectTriggers().some(function(t){return t.getHandlerFunction()==='processNotificationQueue';}))ScriptApp.newTrigger('processNotificationQueue').timeBased().everyMinutes(5).create();}
function processNotificationQueue(){
 var lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
 try{
 var s=ledger(),n=s.getLastRow();if(n<2)return;
 var rows=s.getRange(2,1,n-1,V2_HEADERS.length).getValues(),processed=0,now=Date.now();
 for(var i=0;i<rows.length&&processed<20;i++){var r=rows[i],q=JSON.parse(r[4]);
 for(var j=0;j<2&&processed<20;j++){var status=6+j,attempt=8+j,next=10+j;if(r[status]!=='pending'||Number(r[next])>now)continue;
 var to=j?q.email:(props().getProperty('NOTIFY_EMAIL')||'kosama685@gmail.com'),cc=j?'':(props().getProperty('CC_EMAIL')||'kosama685@gmail.com');
 if(cc.toLowerCase()===to.toLowerCase())cc='';
 if(!email(to)||(cc&&!email(cc))){s.getRange(i+2,status+1).setValue('review');continue;}
 if(MailApp.getRemainingDailyQuota()<(cc?2:1))return;
 var subject=j?'Sasta Milaga — Request received '+q.order_id:'[Sasta Milaga] New request — '+q.order_id;
 var body=j?'We received your request '+q.order_id+'. This is not payment or order confirmation.':'Request '+q.order_id+'\n'+Object.keys(q).map(function(k){return k+': '+q[k];}).join('\n');
 var msg={to:to,subject:subject,body:body};if(cc)msg.cc=cc;if(!j&&q.email)msg.replyTo=q.email;
 s.getRange(i+2,status+1).setValue('sending_review');SpreadsheetApp.flush();
 try{MailApp.sendEmail(msg);s.getRange(i+2,status+1).setValue('accepted_by_mail_provider');}catch(x){s.getRange(i+2,status+1).setValue('review');}
 processed++;
 }}
 }finally{lock.releaseLock();}
}
