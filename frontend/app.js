const $=id=>document.getElementById(id);
let LI=0,cur='ussd';
// [English, Kinyarwanda, French]
const K={
tag:['Book on time. Travel on time.','Gura itike ku gihe. Ugere ku gihe.','Réservez à l’heure. Voyagez à l’heure.'],
pass:['Passenger','Umugenzi','Passager'],drv:['Driver','Umushoferi','Chauffeur'],adm:['Admin','Umuyobozi','Admin'],
name:['Full name','Amazina yose','Nom complet'],phone:['Mobile number','Nimero ya telefoni','Numéro de mobile'],
from:['From','Aho uturuka','De'],to:['To','Aho ujya','Vers'],dist:['District','Akarere','District'],sec:['Sector','Umurenge','Secteur'],
gps:['📍 Use my GPS','📍 Koresha GPS yanjye','📍 Utiliser mon GPS'],find:['Find buses','Shaka bisi','Chercher des bus'],
s1:['1. Your trip','1. Urugendo rwawe','1. Votre trajet'],s2:['2. Pick a time','2. Hitamo isaha','2. Choisir l’heure'],s3:['3. Pay & get ticket','3. Ishyura ubone itike','3. Payer et recevoir le billet'],
nobus:['No buses available.','Nta bisi zihari.','Aucun bus disponible.'],pick:['Select','Hitamo','Choisir'],pay:['Pay','Ishyura','Payer'],left:['seats left','imyanya isigaye','places restantes'],
ok:['Ticket confirmed','Itike yemejwe','Billet confirmé'],showdr:['Show this code to the driver.','Erekana iyi kode umushoferi.','Montrez ce code au chauffeur.'],
same:['Choose two different towns.','Hitamo imijyi ibiri itandukanye.','Choisissez deux villes différentes.'],needp:['Enter your name and a valid number like 0788123456.','Andika amazina na nimero nyayo nka 0788123456.','Entrez votre nom et un numéro valide comme 0788123456.'],
loc:['Locating…','Turimo gushaka aho uri…','Localisation…'],near:['Nearest district:','Akarere kakwegereye:','District le plus proche :'],gpsno:['GPS unavailable. Choose manually.','GPS ntibonetse. Hitamo ubwawe.','GPS indisponible. Choisissez manuellement.'],
id:['Staff ID','Nimero y’umukozi','Identifiant'],key:['Key pass (4 digits)','Ijambo ry’ibanga (imibare 4)','Code d’accès (4 chiffres)'],login:['🔑 Log in','🔑 Injira','🔑 Connexion'],logout:['Log out','Sohoka','Déconnexion'],
wrong:['Wrong ID or key pass.','Nimero cyangwa ijambo ry’ibanga si byo.','Identifiant ou code incorrect.'],locked:['Too many attempts. Locked for 30 s.','Wagerageje kenshi. Hagaritswe amasegonda 30.','Trop d’essais. Bloqué 30 s.'],
secure:['Secure area. Each driver can only open their own bus.','Ahantu hirinzwe. Buri mushoferi areba bisi ye gusa.','Zone sécurisée. Chaque chauffeur ne voit que son bus.'],hello:['Welcome','Murakaza neza','Bienvenue'],nob:['No bus assigned.','Nta bisi wahawe.','Aucun bus assigné.'],
next:['Next stop','Ahakurikira','Prochain arrêt'],board:['Boarding next stop','Binjira ahakurikira','Montent au prochain arrêt'],off:['Getting off there','Bahava aho','Descendent là'],on:['On board now','Bari muri bisi','À bord'],arrive:['Arrive in','Igeze mu minota','Arrivée dans'],min:['min','min','min'],
start:['▶ Start / resume trip','▶ Tangira / komeza','▶ Démarrer / reprendre'],lunch:['🍽 Lunch break','🍽 Ikiruhuko cya sasita','🍽 Pause déjeuner'],endl:['End lunch break','Soza ikiruhuko','Fin de pause'],
close:['🌙 Close tickets for the night','🌙 Funga itike nijoro','🌙 Fermer les billets pour la nuit'],reopen:['Reopen tickets','Ongera ufungure itike','Rouvrir les billets'],
note:['Lunch break and night closing stop new bookings on this bus.','Ikiruhuko no gufunga nijoro bibuza gutega itike kuri iyi bisi.','La pause et la fermeture bloquent les nouvelles réservations.'],
pax:['Passengers','Abagenzi','Passagers'],seat:['Seat','Umwanya','Siège'],pk:['Pick-up','Aho bamutorera','Prise en charge'],drop:['Drop-off','Aho ajya','Descente'],
active:['Active buses','Bisi zikora','Bus actifs'],tot:['Total buses','Bisi zose','Total bus'],sold:['Tickets sold','Itike zagurishijwe','Billets vendus'],sales:['Total sales','Amafaranga yose','Ventes totales'],
track:['Live bus tracking','Aho bisi ziri ubu','Suivi en direct'],money:['Money held by company','Amafaranga ya buri sosiyete','Argent par compagnie'],co:['Company','Sosiyete','Compagnie'],rev:['Revenue','Amafaranga','Revenu'],
buses:['Buses & prices','Bisi n’ibiciro','Bus et prix'],users:['Users & key passes','Abakoresha n’amagambo y’ibanga','Utilisateurs et codes'],price:['Price / stop','Igiciro / ahahagarara','Prix / arrêt'],seats:['Seats','Imyanya','Places'],plate:['Plate','Pulaki','Plaque'],
route:['Route','Inzira','Itinéraire'],time:['Time','Isaha','Heure'],add:['Add','Ongeraho','Ajouter'],rm:['Remove','Kuraho','Retirer'],role:['Role','Uruhare','Rôle'],bus:['Bus','Bisi','Bus'],
req:['Fill all fields (key pass = 4 digits).','Uzuza byose (ijambo = imibare 4).','Remplissez tout (code = 4 chiffres).'],crm:['Remove this bus and its tickets?','Kuraho iyi bisi n’itike zayo?','Retirer ce bus et ses billets ?'],
st_run:['On the road','Mu nzira','En route'],st_lunch:['Lunch break','Ikiruhuko','Pause'],st_closed:['Closed','Ifunze','Fermé'],st_idle:['At origin','Ntirahaguruka','À l’origine'],
sample:['Sectors shown are a sample of Rwanda’s 416.','Imirenge igaragara ni urugero ku 416 yo mu Rwanda.','Les secteurs affichés sont un échantillon des 416.'],
ut:['USSD – no internet needed','USSD – nta interineti bikenewe','USSD – sans internet'],uh:['Dial *123#, then reply with a number.','Kanda *123#, hanyuma usubize n’umubare.','Composez *123#, puis répondez par un chiffre.'],
book:['Book ticket','Gura itike','Réserver'],myt:['My ticket','Itike yanjye','Mon billet'],bstat:['Bus status','Aho bisi igeze','État du bus'],exit:['Exit','Gusohoka','Quitter'],
bye:['Thank you. Travel safe.','Murakoze. Mugire urugendo rwiza.','Merci. Bon voyage.'],inv:['Invalid choice.','Ntabwo ari byo.','Choix invalide.'],ecode:['Enter ticket code:','Andika kode y’itike:','Entrez le code du billet :'],
tnf:['Ticket not found.','Itike ntibonetse.','Billet introuvable.'],paid:['Paid ✔','Wishyuye ✔','Payé ✔'],conf:['1. Confirm','1. Emeza','1. Confirmer'],cancel:['0. Cancel','0. Hagarika','0. Annuler'],
dial:['Dial *123# to start.','Kanda *123# utangire.','Composez *123#.'],reply:['Reply here','Subiza hano','Répondez ici'],sms:['SMS sent.','SMS yoherejwe.','SMS envoyé.'],gpson:['📡 Share my live GPS','📡 Sangiza GPS yanjye','📡 Partager ma position GPS'],gpsoff:['⏹ Stop GPS','⏹ Hagarika GPS','⏹ Arrêter le GPS'],gpsl:['GPS live','GPS irakora','GPS actif'],gpsw:['Waiting for GPS signal…','Dutegereje GPS…','En attente du signal GPS…'],gpsd:['GPS permission denied. Allow location in your browser.','GPS yanze. Emera aho uri muri browser.','GPS refusé. Autorisez la localisation.'],nearst:['Nearest stop','Ahegereye','Arrêt le plus proche']};
const tt=(k,l)=>K[k][l],t=k=>K[k][LI];
const DIS={Gasabo:['Kigali',['Kacyiru','Remera','Kimironko','Gisozi','Jali','Kinyinya','Ndera']],Nyarugenge:['Kigali',['Nyamirambo','Muhima','Kimisagara','Nyakabanda','Gitega']],Kicukiro:['Kigali',['Kicukiro','Gikondo','Niboye','Kanombe','Gatenga']],Muhanga:['Muhanga',['Nyamabuye','Shyogwe','Cyeza','Rongi']],Huye:['Huye',['Ngoma','Tumba','Mukura','Simbi']],Musanze:['Musanze',['Muhoza','Cyuve','Gacaca','Busogo']],Rubavu:['Rubavu',['Gisenyi','Rugerero','Nyundo','Kanama']],Rusizi:['Rusizi',['Kamembe','Nkanka','Gihundwe','Mururu']],Rwamagana:['Rwamagana',['Kigabiro','Muhazi','Fumbwe','Nzige']],Nyagatare:['Nyagatare',['Nyagatare','Rukomo','Karangazi','Matimba']]};
const DL=Object.keys(DIS);
const T={Kigali:[-1.95,30.06],Muhanga:[-2.08,29.75],Huye:[-2.6,29.74],Musanze:[-1.5,29.63],Rubavu:[-1.68,29.26],Rusizi:[-2.48,28.91],Rwamagana:[-1.95,30.43],Nyagatare:[-1.3,30.33]};
const RT={A:['Kigali','Muhanga','Huye'],B:['Kigali','Musanze','Rubavu'],C:['Kigali','Muhanga','Rusizi'],D:['Kigali','Rwamagana','Nyagatare']};
const SEG=45;
let buses=[],tix=[],users=[],S={drv:null,adm:null},setupRequired=false;
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path,{method='GET',body,token}={}){
const headers={},driverPath=path.startsWith('/driver/')||/^\/buses\/\d+\/(status|gps)$/.test(path),adminPath=path.startsWith('/admin/');
const accessToken=token||(adminPath?S.adm?.token:driverPath?S.drv?.token:undefined);
if(accessToken)headers.Authorization='Bearer '+accessToken;
if(body!==undefined)headers['Content-Type']='application/json';
const response=await fetch('/api'+path,{method,headers,body:body===undefined?undefined:JSON.stringify(body)});
const data=response.status===204?null:await response.json();
if(!response.ok){const error=new Error(data?.error||`Request failed (${response.status})`);error.status=response.status;throw error}
return data}
const notifyError=e=>alert(e.message||'The request failed.');
async function refreshBuses(){const previous=new Map(buses.map(bus=>[bus.id,bus]));buses=await api('/buses');for(const bus of buses){const old=previous.get(bus.id);if(old?.gps?.wait&&!bus.gps)bus.gps=old.gps}return buses}
async function refreshAdminData(){const data=await api('/admin/data');buses=data.buses;users=data.users;tix=data.tickets}
async function refreshDriverData(){const data=await api('/driver/data');tix=data.tickets;if(data.bus){const index=buses.findIndex(b=>b.id===data.bus.id);if(index<0)buses.push(data.bus);else{if(buses[index].gps?.wait&&!data.bus.gps)data.bus.gps=buses[index].gps;buses[index]=data.bus}}}
const fmt=n=>'RWF '+Number(n).toLocaleString('en-US'),st=b=>RT[b.r],fare=(b,f,x)=>b.price*(st(b).indexOf(x)-st(b).indexOf(f)),sold=b=>Number(b.sold??tix.filter(x=>x.bus==b.id).length),left=b=>Number(b.left??b.seats-sold(b));
const ok=(b,f,x)=>{const s=st(b),a=s.indexOf(f),c=s.indexOf(x);return a>=0&&c>a&&b.st!='closed'&&b.st!='lunch'&&left(b)>0&&b.i<=a};
const cl={running:'',lunch:'l',closed:'c',idle:'i'},sk={running:'st_run',lunch:'st_lunch',closed:'st_closed',idle:'st_idle'};
const pill=b=>`<span class="pill ${cl[b.st]}">${t(sk[b.st])}</span>`,rl=r=>t({Driver:'drv',Admin:'adm',Passenger:'pass'}[r]);
const opt=a=>a.map(x=>`<option>${x}</option>`).join('');

// ---------- shell ----------
const tabs=[['ussd','📟 USSD','ussd'],['pass','🎫 ','pass'],['drv','🧑‍✈️ ','drv'],['adm','🛠 ','adm']];
function rHead(){$('hd').innerHTML=`<div class="logo">🚌 UbuBus<small>${t('tag')}</small></div><select id="lg" aria-label="Language" onchange="LI=+this.value;rAll()"><option value="0">English</option><option value="1">Kinyarwanda</option><option value="2">Français</option></select>`;$('lg').value=LI;
$('nav').innerHTML=tabs.map(x=>`<button id="n-${x[0]}" onclick="go('${x[0]}')">${x[1]}${x[0]=='ussd'?'':t(x[2])}</button>`).join('')}
function go(k){cur=k;tabs.forEach(x=>{$('v-'+x[0]).classList.toggle('hide',x[0]!=k);$('n-'+x[0]).classList.toggle('on',x[0]==k)});if(k=='drv')rDrv();if(k=='adm')rAdm()}
function rAll(){rHead();rUssd();rPass();rDrv();rAdm();go(cur)}

// ---------- USSD ----------
let U={s:'off',d:{},l:0,out:''};
function rUssd(){if(U.s=='off')U.out=t('dial');$('v-ussd').innerHTML=`<div class="card"><h2>${t('ut')}</h2><p class="mu">${t('uh')}</p><div class="phone"><div class="scr" id="scr"></div><input id="uph" value="0788000000" aria-label="${t('phone')}"><input id="uin" placeholder="${t('reply')}" onkeydown="if(event.key=='Enter')usend()"><div class="flex" style="margin-top:10px"><button class="b" onclick="udial()">*123#</button><button class="b o" onclick="usend()">OK</button></div></div></div>`;uscr()}
const uscr=()=>{$('scr').textContent=U.out};
const um=l=>`UbuBus\n1. ${tt('book',l)}\n2. ${tt('myt',l)}\n3. ${tt('bstat',l)}\n0. ${tt('exit',l)}`;
const ls=(a,f)=>a.map((x,i)=>`${i+1}. ${escapeHTML(f?f(x):x)}`).join('\n');
function udial(){U={s:'lang',d:{},l:0,out:'UbuBus Rwanda\n1. Kinyarwanda\n2. English\n3. Français'};uscr()}
async function usend(){const inp=$('uin'),v=inp.value.trim();inp.value='';if(U.s=='off'||U.s=='end'){udial();return}
const d=U.d,x=k=>tt(k,U.l),c=a=>a[v-1];let o;
const ask=(s,lab,a,f)=>{U.s=s;return lab+'\n'+ls(a,f)};
if(U.s=='lang'){const n=[1,0,2][v-1];if(n===undefined)o='UbuBus Rwanda\n1. Kinyarwanda\n2. English\n3. Français';else{U.l=n;U.s='menu';o=um(n)}U.out=o;uscr();return}
if(v=='0'){U.s='end';U.out=x('bye');uscr();return}
try{
switch(U.s){
case'menu':if(v=='1')o=ask('fd',x('from')+' – '+x('dist'),DL);else if(v=='2'){U.s='code';o=x('ecode')}else if(v=='3'){d.l=buses.filter(b=>b.st!='idle');o=ask('stat',x('bstat'),d.l,b=>b.plate+' '+b.co)}else o=x('inv')+'\n'+um(U.l);break;
case'fd':d.fd=c(DL);o=d.fd?ask('fs',x('from')+' – '+x('sec'),DIS[d.fd][1]):x('inv');break;
case'fs':d.fs=c(DIS[d.fd][1]);if(!d.fs){o=x('inv');break}d.tl=DL.filter(z=>DIS[z][0]!=DIS[d.fd][0]);o=ask('td',x('to')+' – '+x('dist'),d.tl);break;
case'td':d.td=c(d.tl);o=d.td?ask('ts',x('to')+' – '+x('sec'),DIS[d.td][1]):x('inv');break;
case'ts':d.ts=c(DIS[d.td][1]);if(!d.ts){o=x('inv');break}d.f=DIS[d.fd][0];d.t=DIS[d.td][0];d.l=buses.filter(b=>ok(b,d.f,d.t));o=d.l.length?ask('bus',x('time'),d.l,b=>b.dep+' '+b.co+' '+fare(b,d.f,d.t)+' ('+left(b)+')'):(U.s='end',x('nobus'));break;
case'bus':d.b=c(d.l);o=d.b?(U.s='pay',`${d.fs} → ${d.ts}\n${d.b.dep} ${d.b.co}\n${fmt(fare(d.b,d.f,d.t))} MoMo\n${x('conf')}\n${x('cancel')}`):x('inv');break;
case'pay':if(v=='1'){const ph=$('uph').value;const ticket=await api('/tickets',{method:'POST',body:{busId:d.b.id,name:'USSD '+ph,phone:ph,from:d.f,to:d.t,pickup:d.fs+', '+d.fd,dropoff:d.ts+', '+d.td}});const k=await api('/tickets/'+encodeURIComponent(ticket.code)+'/pay',{method:'POST'});await refreshBuses();U.s='end';o=`${x('paid')}\n${k.code}\n${x('seat')} ${k.seat} · ${d.b.plate} ${d.b.dep}\n${x('sms')}`}else o=x('conf')+'\n'+x('cancel');break;
case'code':{const k=await api('/tickets/'+encodeURIComponent(v.toUpperCase()));U.s='end';o=`✔ ${escapeHTML(k.n)}\n${escapeHTML(k.pk)} → ${escapeHTML(k.dp)}\n${x('seat')} ${k.seat}`;break}
case'stat':{const b=c(d.l);U.s='end';o=!b?x('inv'):b.st=='running'?`${b.plate}\n${x('next')}: ${st(b)[b.i+1]}\n${x('arrive')} ${Math.ceil((1-b.p)*SEG)} ${x('min')}`:`${b.plate}\n${t(sk[b.st])}`;break}
default:o=x('inv')}
}catch(error){U.s='end';o=error.message}
U.out=o;uscr()}

// ---------- PASSENGER ----------
let P={};
const fillS=w=>{$('p'+w+'s').innerHTML=opt(DIS[$('p'+w+'d').value][1])};
function rPass(){$('v-pass').innerHTML=`<div class="two"><div class="card"><h2>${t('s1')}</h2>
<div class="row"><div><label>${t('name')}</label><input id="pn"></div><div><label>${t('phone')}</label><input id="pp" inputmode="tel" placeholder="078XXXXXXX"></div></div>
<label>${t('from')}</label><div class="row"><select id="pfd" aria-label="${t('dist')}" onchange="fillS('f')">${opt(DL)}</select><select id="pfs" aria-label="${t('sec')}"></select></div>
<label>${t('to')}</label><div class="row"><select id="ptd" aria-label="${t('dist')}" onchange="fillS('t')">${opt(DL)}</select><select id="pts" aria-label="${t('sec')}"></select></div>
<div class="flex" style="margin-top:14px"><button class="b o" onclick="gps()">${t('gps')}</button><button class="b" onclick="find()">${t('find')}</button></div><div class="mu" id="gm" style="margin-top:6px"></div><p class="mu">${t('sample')}</p></div>
<div class="card"><h2>${t('s2')}</h2><div id="pr"></div></div></div><div id="pk"></div>`;$('ptd').value='Huye';fillS('f');fillS('t')}
function gps(){const m=$('gm');if(!navigator.geolocation){m.textContent=t('gpsno');return}m.textContent=t('loc');
navigator.geolocation.getCurrentPosition(p=>{let b,bd=1e9;Object.keys(T).forEach(k=>{const d=(T[k][0]-p.coords.latitude)**2+(T[k][1]-p.coords.longitude)**2;if(d<bd){bd=d;b=k}});const dn=DL.find(z=>DIS[z][0]==b);$('pfd').value=dn;fillS('f');m.textContent=t('near')+' '+dn},()=>m.textContent=t('gpsno'),{timeout:8000})}
function find(){const f=DIS[$('pfd').value][0],x=DIS[$('ptd').value][0];P={};$('pk').innerHTML='';
if(f==x){$('pr').innerHTML=`<span class="err">${t('same')}</span>`;return}
const l=buses.filter(b=>ok(b,f,x)).sort((a,b)=>a.dep.localeCompare(b.dep));
$('pr').innerHTML=l.length?l.map(b=>`<div class="bus" id="pb${b.id}"><div><div class="time">${escapeHTML(b.dep)}</div><div class="mu">${escapeHTML(b.co)} · ${escapeHTML(b.plate)}</div></div><div><b>${fmt(fare(b,f,x))}</b><div class="mu">${left(b)} ${t('left')}</div></div><button class="b" onclick="pick(${b.id})">${t('pick')}</button></div>`).join(''):t('nobus')}
function pick(id){const b=buses.find(z=>z.id==id),f=DIS[$('pfd').value][0],x=DIS[$('ptd').value][0];
P={b,f,x,pk:$('pfs').value+', '+$('pfd').value,dp:$('pts').value+', '+$('ptd').value};
document.querySelectorAll('#pr .bus').forEach(e=>e.classList.remove('sel'));$('pb'+id).classList.add('sel');
$('pk').innerHTML=`<div class="card"><h2>${t('s3')}</h2><p><b>${escapeHTML(P.pk)}</b> → <b>${escapeHTML(P.dp)}</b><br><span class="mu">${escapeHTML(b.dep)} · ${escapeHTML(b.co)} · ${escapeHTML(b.plate)}</span></p><button class="b" onclick="buy()">${t('pay')} ${fmt(fare(b,f,x))} (MoMo)</button></div>`}
async function buy(){const n=$('pn').value.trim(),ph=$('pp').value.trim();if(!n||!/^07\d{8}$/.test(ph)){alert(t('needp'));return}
try{const chosen={...P.b},ticket=await api('/tickets',{method:'POST',body:{busId:chosen.id,name:n,phone:ph,from:P.f,to:P.x,pickup:P.pk,dropoff:P.dp}});const k=await api('/tickets/'+encodeURIComponent(ticket.code)+'/pay',{method:'POST'});await refreshBuses();find();
$('pk').innerHTML=`<div class="card ticket"><h2>✔ ${t('ok')}</h2><div class="code">${escapeHTML(k.code)}</div><p><b>${escapeHTML(k.n)}</b> · ${escapeHTML(k.ph)}<br>${escapeHTML(k.pk)} → ${escapeHTML(k.dp)}<br>${escapeHTML(chosen.plate)} (${escapeHTML(chosen.co)}) · ${escapeHTML(chosen.dep)} · ${t('seat')} ${k.seat}<br><b>${fmt(k.fare)}</b></p><p class="mu">${t('showdr')}</p></div>`}
catch(error){notifyError(error)}}

// ---------- LOGIN ----------
function loginForm(k){return `<div class="card lock"><div class="ic">${k=='drv'?'🚌':'🛡️'}</div><h2>${t(k)}</h2><p class="mu">${t('secure')}</p>
<label style="text-align:left">${t('id')}</label><input id="li${k}" autocomplete="username" placeholder="${k=='drv'?'D001':'A001'}"><label style="text-align:left">${t('key')}</label><input id="lk${k}" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password" onkeydown="if(event.key=='Enter')login('${k}')">
<div class="err" id="le${k}"></div><button class="b" style="width:100%;margin-top:6px" onclick="login('${k}')">${t('login')}</button></div>`}
function firstAdminForm(){return `<div class="card lock"><div class="ic">🛡️</div><h2>Create administrator</h2><p class="mu">Set up the first administrator account for this database.</p>
<label style="text-align:left">${t('name')}</label><input id="setupName" autocomplete="name"><label style="text-align:left">${t('phone')}</label><input id="setupPhone" inputmode="tel" placeholder="0788123456">
<label style="text-align:left">${t('key')}</label><input id="setupPin" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password">
<div class="err" id="setupError"></div><button class="b" style="width:100%;margin-top:6px" onclick="createFirstAdmin()">Create account</button></div>`}
async function createFirstAdmin(){const error=$('setupError');try{const result=await api('/setup/admin',{method:'POST',body:{name:$('setupName').value.trim(),phone:$('setupPhone').value.trim(),pin:$('setupPin').value}});S.adm={...result.user,token:result.token};setupRequired=false;await refreshAdminData();rAdm()}catch(e){error.textContent=e.message}}
async function login(k){const error=$('le'+k);try{const result=await api('/auth/login',{method:'POST',body:{id:$('li'+k).value.trim(),pin:$('lk'+k).value,role:k=='drv'?'Driver':'Admin'}});S[k]={...result.user,token:result.token};setupRequired=false;if(k=='drv')await refreshDriverData();else await refreshAdminData();k=='drv'?rDrv():rAdm()}catch(e){S[k]=null;error.textContent=e.message}}
async function out(k){const user=S[k];if(k=='drv'&&user){const b=buses.find(z=>z.id==user.bus);if(b&&b.gps){navigator.geolocation.clearWatch(GW);GW=null;try{await api('/buses/'+b.id+'/gps',{method:'PATCH',body:{clear:true},token:user.token})}catch(e){notifyError(e)}}}S[k]=null;tix=[];users=[];k=='drv'?rDrv():rAdm()}

// ---------- DRIVER ----------
function rDrv(){const u=S.drv;$('v-drv').innerHTML=u?`<div class="card"><div class="flex sp"><div><div class="mu">${t('hello')}</div><h2 style="margin:0">${escapeHTML(u.n)} · ${escapeHTML(u.id)}</h2></div><button class="b o" onclick="out('drv')">${t('logout')}</button></div></div><div id="dl"></div>`:loginForm('drv');if(u)liveDrv()}
function liveDrv(){const el=$('dl'),u=S.drv;if(!el||!u||cur!='drv')return;const b=buses.find(z=>z.id==u.bus);if(!b){el.innerHTML=`<div class="card">${t('nob')}</div>`;return}
const s=st(b),nx=s[b.i+1],bd=nx?tix.filter(z=>z.bus==b.id&&z.f==nx):[],on=tix.filter(z=>z.bus==b.id&&s.indexOf(z.f)<=b.i&&s.indexOf(z.t)>b.i).length,of=nx?tix.filter(z=>z.bus==b.id&&z.t==nx).length:0;
el.innerHTML=`<div class="card"><div class="flex sp"><h2 style="margin:0">${escapeHTML(b.plate)} · ${s.map(escapeHTML).join(' → ')}</h2>${pill(b)}</div>
<div class="row" style="margin:16px 0"><div class="stat"><b>${nx||'—'}</b><span class="mu">${t('next')}</span></div><div class="stat"><b>${bd.length}</b><span class="mu">${t('board')}</span></div><div class="stat"><b>${of}</b><span class="mu">${t('off')}</span></div><div class="stat"><b>${on}</b><span class="mu">${t('on')}</span></div></div>
${b.st=='running'&&nx?`<div class="flex sp"><span>${s[b.i]}</span><b>${nx}: ${t('arrive')} ${Math.ceil((1-b.p)*SEG)} ${t('min')}</b></div><div class="road"><span class="bs" style="left:${b.p*100}%">🚌</span><div class="bar"><i style="width:${b.p*100}%"></i></div></div>`:''}
<div class="flex" style="margin-top:14px"><button class="b" onclick="act('go')" ${b.st=='running'||b.st=='closed'||!nx?'disabled':''}>${t('start')}</button><button class="b w" onclick="act('lunch')" ${b.st=='closed'?'disabled':''}>${b.st=='lunch'?t('endl'):t('lunch')}</button><button class="b r" onclick="act('close')">${b.st=='closed'?t('reopen'):t('close')}</button><button class="b o" onclick="gpsToggle()">${b.gps?t('gpsoff'):t('gpson')}</button></div>${gpsInfo(b)}<p class="mu">${t('note')}</p></div>
<div class="card"><h3>${t('pax')} (${sold(b)}/${b.seats})</h3><div class="wx"><table><tr><th>${t('seat')}</th><th>${t('name')}</th><th>${t('pk')}</th><th>${t('drop')}</th></tr>${tix.filter(z=>z.bus==b.id).map(z=>`<tr><td>${z.seat}</td><td>${escapeHTML(z.n)}</td><td>${escapeHTML(z.pk)}</td><td>${escapeHTML(z.dp)}</td></tr>`).join('')}</table></div></div>`}
let GW=null;
const km=(a,b)=>Math.hypot((a[0]-b[0])*111,(a[1]-b[1])*111*Math.cos(a[0]*Math.PI/180));
async function gpsToggle(){const b=buses.find(z=>z.id==S.drv.bus);if(b.gps){navigator.geolocation.clearWatch(GW);GW=null;b.gps=null;try{await api('/buses/'+b.id+'/gps',{method:'PATCH',body:{clear:true}});await refreshBuses()}catch(e){notifyError(e)}liveDrv();return}
if(!navigator.geolocation){alert(t('gpsno'));return}
b.gps={wait:true};
GW=navigator.geolocation.watchPosition(async p=>{const current=buses.find(z=>z.id==b.id)||b;const g=current.gps;if(!g)return;g.wait=false;g.pos=[p.coords.latitude,p.coords.longitude];g.acc=Math.round(p.coords.accuracy);gpsSync(current);try{const updated=await api('/buses/'+current.id+'/gps',{method:'PATCH',body:{latitude:g.pos[0],longitude:g.pos[1],accuracy:g.acc,currentStopIndex:current.i,progress:current.p,status:current.st}});const index=buses.findIndex(z=>z.id==updated.id);if(index>=0)buses[index]=updated;liveDrv()}catch(error){navigator.geolocation.clearWatch(GW);GW=null;notifyError(error);liveDrv()}},async()=>{b.gps=null;try{await api('/buses/'+b.id+'/gps',{method:'PATCH',body:{clear:true}})}catch(error){notifyError(error)}alert(t('gpsd'));liveDrv()},{enableHighAccuracy:true,maximumAge:2000,timeout:20000});liveDrv()}
function gpsSync(b){if(b.st!='running')return;const s=st(b),a=T[s[b.i]],n=T[s[b.i+1]];if(!n)return;const g=b.gps.pos,tot=km(a,n);
if(km(g,n)<1.5){b.i++;b.p=0;if(b.i>=s.length-1){b.i=s.length-1;b.st='idle'}}else if(km(a,g)<=tot*1.5)b.p=Math.min(.99,km(a,g)/tot)}
function gpsInfo(b){const g=b.gps;if(!g)return '';if(g.wait||!g.pos)return `<p class="mu">${t('gpsw')}</p>`;
const ns=st(b).reduce((m,k)=>km(g.pos,T[k])<km(g.pos,T[m])?k:m);
return `<p><span class="pill">${t('gpsl')}</span> ${g.pos[0].toFixed(5)}, ${g.pos[1].toFixed(5)} · ±${g.acc} m<br><span class="mu">${t('nearst')}: ${ns} (${km(g.pos,T[ns]).toFixed(1)} km)</span></p>`}
async function act(a){const b=buses.find(z=>z.id==S.drv.bus);if(!b)return;let status=b.st;if(a=='go')status='running';if(a=='lunch')status=b.st=='lunch'?'running':'lunch';if(a=='close')status=b.st=='closed'?'idle':'closed';try{await api('/buses/'+b.id+'/status',{method:'PATCH',body:{status}});await refreshBuses();await refreshDriverData();liveDrv()}catch(error){notifyError(error)}}

// ---------- ADMIN ----------
function rAdm(){if(!S.adm){$('v-adm').innerHTML=setupRequired?firstAdminForm():loginForm('adm');return}
$('v-adm').innerHTML=`<div class="flex sp" style="margin-bottom:12px"><h2 style="margin:0">${t('hello')}, ${escapeHTML(S.adm.n)}</h2><button class="b o" onclick="out('adm')">${t('logout')}</button></div><div id="al"></div>
<div class="card"><h2>${t('buses')}</h2><div class="wx"><table><tr><th>${t('plate')}</th><th>${t('co')}</th><th>${t('route')}</th><th>${t('time')}</th><th>${t('price')}</th><th>${t('seats')}</th><th></th></tr>
${buses.map(b=>`<tr><td>${escapeHTML(b.plate)}</td><td>${escapeHTML(b.co)}</td><td>${st(b).map(escapeHTML).join('–')}</td><td>${escapeHTML(b.dep)}</td><td><input type="number" min="0" step="100" value="${b.price}" onchange="edit(${b.id},'price',this.value)" style="width:100px"></td><td><input type="number" min="1" value="${b.seats}" onchange="edit(${b.id},'seats',this.value)" style="width:70px"></td><td><button class="b r" onclick="rmBus(${b.id})">${t('rm')}</button></td></tr>`).join('')}</table></div>
<div class="row" style="margin-top:14px"><input id="ap" placeholder="${t('plate')} RAJ 700G"><input id="ac" placeholder="${t('co')}"><select id="ar">${Object.keys(RT).map(k=>`<option value="${k}">${RT[k].join(' – ')}</option>`).join('')}</select><input id="ad" type="time" value="08:00"><input id="aq" type="number" value="2500"><button class="b" onclick="addBus()">${t('add')}</button></div></div>
<div class="card"><h2>${t('users')}</h2><div class="wx"><table><tr><th>${t('id')}</th><th>${t('name')}</th><th>${t('role')}</th><th>${t('bus')}</th><th>${t('key').split(' (')[0]}</th><th></th></tr>
${users.map((u,i)=>`<tr><td>${escapeHTML(u.id||'—')}</td><td>${escapeHTML(u.n)}</td><td>${rl(u.ro)}</td><td>${u.ro=='Driver'?`<select onchange="setBus(${i},this.value)" style="width:120px">${buses.map(b=>`<option value="${b.id}" ${b.id==u.bus?'selected':''}>${escapeHTML(b.plate)}</option>`).join('')}</select>`:'—'}</td><td><input type="password" inputmode="numeric" maxlength="4" placeholder="Set new PIN" onchange="setPin(${i},this)" style="width:100px"></td><td><button class="b r" onclick="rmUser(${i})">${t('rm')}</button></td></tr>`).join('')}</table></div>
<div class="row" style="margin-top:14px"><input id="un" placeholder="${t('name')}"><input id="up" placeholder="${t('phone')}"><select id="ur"><option value="Driver">${t('drv')}</option><option value="Admin">${t('adm')}</option></select><select id="ub">${buses.map(b=>`<option value="${b.id}">${escapeHTML(b.plate)}</option>`).join('')}</select><input id="uk" type="password" inputmode="numeric" maxlength="4" placeholder="${t('key').split(' (')[0]}"><button class="b" onclick="addUser()">${t('add')}</button></div></div>`;liveAdm()}
async function setPin(i,el){const user=users[i],pin=el.value;if(!user||!pin)return;if(!/^\d{4}$/.test(pin)){alert(t('req'));el.value='';return}try{await api('/admin/users/'+encodeURIComponent(user.id),{method:'PATCH',body:{pin}});el.value='';await refreshAdminData();rAdm()}catch(error){notifyError(error)}}
async function setBus(i,value){const user=users[i];if(!user)return;try{await api('/admin/users/'+encodeURIComponent(user.id),{method:'PATCH',body:{bus:Number(value)}});await refreshAdminData();rAdm()}catch(error){notifyError(error)}}
async function edit(id,k,v){try{await api('/admin/buses/'+id,{method:'PATCH',body:{[k]:Number(v)}});await refreshAdminData();rAdm()}catch(error){notifyError(error);rAdm()}}
async function rmBus(id){if(!confirm(t('crm')))return;try{await api('/admin/buses/'+id,{method:'DELETE'});await refreshAdminData();rAdm()}catch(error){notifyError(error)}}
async function addBus(){const p=$('ap').value.trim(),c=$('ac').value.trim();if(!p||!c){alert(t('req'));return}try{await api('/admin/buses',{method:'POST',body:{plate:p,company:c,route:$('ar').value,departure:$('ad').value,price:Number($('aq').value)||2000,seats:30}});await refreshAdminData();rAdm()}catch(error){notifyError(error)}}
async function addUser(){const n=$('un').value.trim(),ph=$('up').value.trim(),pin=$('uk').value,ro=$('ur').value;if(!n||!ph||!/^\d{4}$/.test(pin)){alert(t('req'));return}
try{await api('/admin/users',{method:'POST',body:{name:n,phone:ph,pin,role:ro,bus:ro=='Driver'?Number($('ub').value):undefined}});await refreshAdminData();rAdm()}catch(error){notifyError(error)}}
async function rmUser(i){const user=users[i];if(!user||user.id===S.adm.id)return;try{await api('/admin/users/'+encodeURIComponent(user.id),{method:'DELETE'});await refreshAdminData();rAdm()}catch(error){notifyError(error)}}
function liveAdm(){const el=$('al');if(!el||!S.adm||cur!='adm')return;
const paidTickets=tix.filter(z=>z.paid),tot=paidTickets.reduce((a,z)=>a+z.fare,0),cos={};buses.forEach(b=>cos[b.co]=cos[b.co]||{n:0,r:0,t:0});buses.forEach(b=>cos[b.co].n++);paidTickets.forEach(z=>{const b=buses.find(y=>y.id==z.bus);if(b){cos[b.co].r+=z.fare;cos[b.co].t++}});
const W=560,H=300,X=l=>(l-28.8)/1.7*W,Y=l=>(-l-1.2)/1.5*H;
let g=Object.values(RT).map(r=>`<polyline fill="none" stroke="var(--bd)" stroke-width="3" points="${r.map(k=>X(T[k][1])+','+Y(T[k][0])).join(' ')}"/>`).join('')+Object.keys(T).map(k=>`<circle cx="${X(T[k][1])}" cy="${Y(T[k][0])}" r="4" fill="var(--mu)"/><text x="${X(T[k][1])+7}" y="${Y(T[k][0])+4}">${k}</text>`).join('');
buses.forEach(b=>{const s=st(b),a=T[s[b.i]],n=T[s[Math.min(b.i+1,s.length-1)]],p=b.st=='running'?b.p:0,gp=b.gps&&b.gps.pos,la=gp?gp[0]:a[0]+(n[0]-a[0])*p,lo=gp?gp[1]:a[1]+(n[1]-a[1])*p,c={running:'var(--ac)',lunch:'var(--wn)',closed:'var(--er)',idle:'var(--mu)'}[b.st];g+=`<circle cx="${X(lo)}" cy="${Y(la)}" r="7" fill="${c}" stroke="#fff" stroke-width="2"/><text x="${X(lo)-14}" y="${Y(la)-10}" style="font-weight:700">${escapeHTML(b.plate.slice(-4))}</text>`});
el.innerHTML=`<div class="card"><div class="row"><div class="stat"><b>${buses.filter(b=>b.st=='running').length}</b><span class="mu">${t('active')}</span></div><div class="stat"><b>${buses.length}</b><span class="mu">${t('tot')}</span></div><div class="stat"><b>${tix.length}</b><span class="mu">${t('sold')}</span></div><div class="stat"><b style="font-size:19px;padding:5px 0">${fmt(tot)}</b><span class="mu">${t('sales')}</span></div></div></div>
<div class="two"><div class="card"><h2>${t('track')}</h2><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${t('track')}">${g}</svg></div>
<div class="card"><h2>${t('money')}</h2><div class="wx"><table><tr><th>${t('co')}</th><th>${t('bus')}</th><th>${t('sold')}</th><th>${t('rev')}</th></tr>${Object.entries(cos).map(([k,v])=>`<tr><td>${escapeHTML(k)}</td><td>${v.n}</td><td>${v.t}</td><td><b>${fmt(v.r)}</b></td></tr>`).join('')}</table></div>${buses.map(b=>`<div class="flex sp" style="padding:4px 0"><span>${escapeHTML(b.plate)}${b.gps&&b.gps.pos?' 📡':''} <span class="mu">${escapeHTML(b.co)}</span></span>${pill(b)}</div>`).join('')}</div></div>`}

async function initApp(){try{const initial=await api('/bootstrap');buses=initial.buses;setupRequired=initial.needsAdmin;rHead();rUssd();rPass();rDrv();rAdm();go('ussd');
setInterval(async()=>{try{await refreshBuses();if(S.drv)await refreshDriverData();if(S.adm)await refreshAdminData();liveDrv();liveAdm()}catch(error){console.error('Unable to refresh UbuBus data:',error)}},3000)}
catch(error){const main=document.querySelector('main');main.innerHTML='';const card=document.createElement('div');card.className='card err';card.textContent=`Cannot connect to the UbuBus backend: ${error.message}. Start it with npm start from the backend folder.`;main.appendChild(card)}}
initApp();