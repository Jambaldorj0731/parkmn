// ── STATE ──────────────────────────────────────────────────
const APP_STORAGE_KEY='parkgo-demo-v5';
let activeSession=null, walletBalance=12500;
let selectedExtendHours=1;
let currentPmName='', currentPmAddr='', currentPmPrice=500, currentPmAvail=12, currentPmTotal=0;
let sessionTimer=null, sessionSeconds=0, selectedPayMethod=1;
let isDark=true;
let selectedTopupAmount=5000, selectedTopupMethod=1;
let mapLayer='std';
let unreadCount=3;
let selectedVehicleId=1;
let userProfile={name:'Болд-Эрдэнэ Д.',email:'bold@example.mn',badge:'⭐ Premium гишүүн'};
let vehicles=[
  {id:1, plate:'1234 АА', name:'Toyota Camry 2020 · Цагаан', isDefault:true},
  {id:2, plate:'5678 ВВ', name:'Lexus RX 2019 · Хар', isDefault:false}
];

const historyData=[
  {id:1,name:'Сансар Plaza',date:'2025-03-15  14:30',duration:'2ц 30мин',amount:'₮1,250',status:'paid'},
  {id:2,name:'Цэнтрал тауэр',date:'2025-03-14  09:00',duration:'1ц 15мин',amount:'₮750',status:'paid'},
  {id:3,name:'Гандан авто',date:'2025-03-12  18:45',duration:'45 мин',amount:'₮225',status:'paid'},
  {id:4,name:'Сансар Plaza',date:'2025-03-10  11:00',duration:'3ц',amount:'₮1,800',status:'paid'},
  {id:5,name:'State Dept.',date:'2025-03-08  16:20',duration:'—',amount:'₮0',status:'cancelled'},
];

// ── CLOCK ──────────────────────────────────────────────────
function updateClock(){
  const n=new Date();
  document.getElementById('sTime').textContent=
    String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');
}
updateClock(); setInterval(updateClock,15000);

// ── THEME ──────────────────────────────────────────────────
function applyTheme(){
  document.documentElement.setAttribute('data-theme',isDark?'dark':'light');
  const btn=document.getElementById('themeBtn');
  if(btn){
    btn.innerHTML=isDark
      ?'<svg width="18" height="18" style="color:var(--text2)"><use href="#ic-moon"/></svg>'
      :'<svg width="18" height="18" style="color:var(--text2)"><use href="#ic-sun"/></svg>';
  }
}
function toggleTheme(){
  isDark=!isDark;
  applyTheme();
  persistAppState();
}

// ── TABS ───────────────────────────────────────────────────
function goTab(name){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
  ['home','map','history','profile'].forEach(n=>{
    const el=document.getElementById('ti-'+n);
    if(el)el.style.color='var(--text3)';
  });
  document.getElementById(name)?.classList.add('active');
  document.getElementById('tab-'+name)?.classList.add('active');
  const ti=document.getElementById('ti-'+name);
  if(ti)ti.style.color='var(--green)';
  if(name==='history')renderHistory('all');
  if(name==='home')renderHomeSession();
  if(name==='profile'){
    renderProfileHeader();
    renderVehicles();
  }
}

// ── HOME SESSION ───────────────────────────────────────────
function renderHomeSession(){
  const card=document.getElementById('homeSessionCard');
  if(!activeSession){
    card.innerHTML=`<div class="no-parking-card">
      <div class="no-parking-icon"><svg width="28" height="28" style="color:var(--text3)"><use href="#ic-park"/></svg></div>
      <div class="no-parking-title">Идэвхтэй зогсоол байхгүй</div>
      <div class="no-parking-sub">Ойрхон зогсоолыг хайж захиалаарай</div>
      <button class="btn btn-green" onclick="goTab('map')" style="justify-content:center">
        <svg width="15" height="15"><use href="#ic-map"/></svg> Зогсоол хайх
      </button>
    </div>`;
  } else {
    card.innerHTML=`<div class="active-card">
      <div class="active-tag"><span class="live-dot"></span>ЗОГСООЛД БАЙНА</div>
      <div class="session-location">${activeSession.name}</div>
      <div class="session-zone">
        <svg width="12" height="12" style="color:var(--text2)"><use href="#ic-pin"/></svg>
        ${activeSession.addr} · Байрлал <strong style="color:var(--green)">${activeSession.slot}</strong> · Машин <strong style="color:var(--text)">${activeSession.vehiclePlate||'—'}</strong>
      </div>
      <div class="session-stats">
        <div class="s-stat">
          <div class="session-timer" id="liveTimer">00:00</div>
          <div class="lbl">Өнгөрсөн цаг</div>
        </div>
        <div class="s-stat">
          <div class="val">₮${activeSession.pricePerHour.toLocaleString()}</div>
          <div class="lbl">Тариф / цаг</div>
        </div>
        <div class="s-stat">
          <div class="val" id="liveCost">₮0</div>
          <div class="lbl">Одоогийн дүн</div>
        </div>
      </div>
      <div class="session-actions">
        <button class="btn btn-outline" onclick="openPayModal()" style="flex:1;justify-content:center">
          <svg width="14" height="14"><use href="#ic-check"/></svg> Дуусгах
        </button>
        <button class="btn btn-ghost" onclick="openQRModal()" style="flex:1;justify-content:center">
          <svg width="14" height="14"><use href="#ic-qr"/></svg> QR код
        </button>
        <button class="btn btn-green" onclick="openPayModal()" style="flex:1;justify-content:center">
          <svg width="14" height="14"><use href="#ic-wallet"/></svg> Төлбөр
        </button>
      </div>
    </div>`;
    startLiveTimer();
    updateDynamicIsland(true);
  }
  document.getElementById('homeHistList').innerHTML=historyData.slice(0,3).map(h=>histItemHTML(h)).join('');
}

function startLiveTimer(){
  if(sessionTimer)clearInterval(sessionTimer);
  sessionTimer=setInterval(()=>{
    sessionSeconds++;
    const elapsed=getElapsedSeconds();
    sessionSeconds=elapsed;
    const m=String(Math.floor(elapsed/60)).padStart(2,'0');
    const s=String(elapsed%60).padStart(2,'0');
    const el=document.getElementById('liveTimer');
    if(el)el.textContent=m+':'+s;
    const di=document.getElementById('diTimer');
    if(di)di.textContent=m+':'+s;
    const ce=document.getElementById('liveCost');
    if(ce&&activeSession)ce.textContent='₮'+getParkingBaseAmount(getElapsedSeconds(),activeSession.pricePerHour).toLocaleString();
    persistAppState();
  },1000);
}

function updateDynamicIsland(active){
  const di=document.getElementById('dynamicIsland');
  const live=document.getElementById('diLive');
  if(active){
    di.classList.add('expanded');
    live.classList.add('show');
  } else {
    di.classList.remove('expanded');
    live.classList.remove('show');
  }
}

// ── PARK MODAL ─────────────────────────────────────────────
function openParkModal(name,addr,price,avail,total){
  const pn=parseInt(price.replace(/[^0-9]/g,''));
  currentPmName=name; currentPmAddr=addr; currentPmPrice=pn; currentPmAvail=avail;
  document.getElementById('pmName').textContent=name;
  document.getElementById('pmAddr').textContent='📍 '+addr;
  document.getElementById('pmPrice').textContent=price;
  document.getElementById('pmAvailTag').textContent=avail+' байрлал';
  renderVehicleSelector();
  updatePmTotal();
  openModal('parkModal');
}
function closeParkModal(){closeModal('parkModal');}
function updatePmTotal(){
  const totalEl=document.getElementById('pmTotal');
  if(totalEl) totalEl.textContent='₮0';
  const helper=document.getElementById('parkBillingNote');
  if(helper) helper.textContent='Төлбөр гарах үед бодит зогссон хугацаагаар тооцно';
}
function getElapsedSeconds(){
  if(!activeSession?.startTime) return sessionSeconds||0;
  return Math.max(0, Math.floor((Date.now()-new Date(activeSession.startTime).getTime())/1000));
}
function formatDuration(totalSeconds){
  const hrs=Math.floor(totalSeconds/3600);
  const mins=Math.floor((totalSeconds%3600)/60);
  if(hrs>0 && mins>0) return `${hrs}ц ${mins}мин`;
  if(hrs>0) return `${hrs}ц`;
  return `${Math.max(1,mins)} мин`;
}
function getParkingBaseAmount(seconds, pricePerHour){
  const minSeconds=15*60;
  const billableSeconds=Math.max(seconds, minSeconds);
  return Math.round((billableSeconds/3600)*pricePerHour);
}
function selectVehicle(n){
  selectedVehicleId=n;
  document.querySelectorAll('.v-chip').forEach(chip=>{
    chip.classList.toggle('selected',Number(chip.dataset.vehicleId)===n);
  });
}

function startParking(){
  if(!currentPmName)return;
  const slots=['A-12','B-07','C-03','D-15','A-04','B-21','C-08'];
  const startedAt=new Date();
  const vehicle=(vehicles.find(v=>v.id===selectedVehicleId) || vehicles.find(v=>v.isDefault) || vehicles[0] || null);
  activeSession={
    name:currentPmName,
    addr:currentPmAddr,
    pricePerHour:currentPmPrice,
    slot:slots[Math.floor(Math.random()*slots.length)],
    startTime:startedAt.toISOString(),
    vehicleId:vehicle?.id||null,
    vehiclePlate:vehicle?.plate||'—'
  };
  sessionSeconds=0;
  closeModal('parkModal');
  showToast('✓ Зогсоолд орлоо. Төлбөр хугацаагаар бодогдоно!');
  historyData.unshift({
    id:Date.now(),
    name:currentPmName,
    date:startedAt.toLocaleString('mn'),
    duration:'Явж байна',
    amount:'₮0',
    status:'active'
  });
  document.getElementById('histDot').classList.add('show');
  updateProfileStats();
  persistAppState();
  setTimeout(()=>{goTab('home');},300);
}

// ── QR MODAL ───────────────────────────────────────────────
function openQRModal(){
  if(!activeSession){showToast('Идэвхтэй зогсоол байхгүй байна',true);return;}
  document.getElementById('qrSlot').textContent=activeSession.slot;
  openModal('qrModal');
}

// ── PAY MODAL ──────────────────────────────────────────────
function openPayModal(){
  if(!activeSession){showToast('Идэвхтэй зогсоол байхгүй байна',true);return;}
  const elapsedSeconds=getElapsedSeconds();
  const base=getParkingBaseAmount(elapsedSeconds, activeSession.pricePerHour);
  const fee=150, tax=Math.floor(base*.1), total=base+fee+tax;
  document.getElementById('payAmount').textContent='₮'+total.toLocaleString();
  document.getElementById('pb1').textContent='₮'+base.toLocaleString();
  document.getElementById('pb2').textContent='₮'+tax.toLocaleString();
  document.getElementById('pb3').textContent='₮'+total.toLocaleString();
  openModal('payModal');
}
function closePayModal(){closeModal('payModal');}
function selectPayMethod(n){
  selectedPayMethod=n;
  [1,2,3].forEach(i=>document.getElementById('pm'+i).classList.toggle('sel',i===n));
}
function confirmPayment(){
  const elapsedSeconds=getElapsedSeconds();
  const base=getParkingBaseAmount(elapsedSeconds, (activeSession?.pricePerHour||500));
  const total=base+150+Math.floor(base*.1);
  if(selectedPayMethod===1){
    if(walletBalance<total){showToast('Хэтэвчний үлдэгдэл хүрэлцэхгүй байна!',true);return;}
    walletBalance-=total;
    updateWalletDisplay();
  }
  const activeHist=historyData.find(h=>h.status==='active');
  if(activeHist){
    activeHist.status='paid';
    activeHist.amount='₮'+total.toLocaleString();
    activeHist.duration=formatDuration(elapsedSeconds);
  }
  if(sessionTimer)clearInterval(sessionTimer);
  activeSession=null;
  sessionSeconds=0;
  closeModal('payModal');
  updateDynamicIsland(false);
  updateProfileStats();
  persistAppState();
  showToast('✓ Төлбөр амжилттай төлөгдлөө!');
  setTimeout(()=>renderHomeSession(),400);
}

// ── CANCEL PARKING ─────────────────────────────────────────
function openCancelModal(){
  if(!activeSession){showToast('Идэвхтэй зогсоол байхгүй',true);return;}
  openModal('cancelModal');
}
function cancelParking(){
  const activeHist=historyData.find(h=>h.status==='active');
  if(activeHist){
    activeHist.status='cancelled';
    activeHist.duration='—';
    activeHist.amount='₮0';
  }
  if(sessionTimer)clearInterval(sessionTimer);
  activeSession=null;
  sessionSeconds=0;
  closeModal('cancelModal');
  updateDynamicIsland(false);
  updateProfileStats();
  persistAppState();
  showToast('Зогсоол цуцлагдлаа');
  setTimeout(()=>renderHomeSession(),400);
}

// ── EXTEND ─────────────────────────────────────────────────
function openExtendModal(){
  if(!activeSession){showToast('Идэвхтэй зогсоол байхгүй байна',true);return;}
  selectedExtendHours=1;
  document.getElementById('extendHours').textContent=1;
  updateExtendCost();
  openModal('extendModal');
}
function closeExtendModal(){closeModal('extendModal');}
function changeExtend(d){
  selectedExtendHours=Math.max(1,Math.min(6,selectedExtendHours+d));
  document.getElementById('extendHours').textContent=selectedExtendHours;
  updateExtendCost();
}
function updateExtendCost(){
  const c=selectedExtendHours*(activeSession?.pricePerHour||500);
  document.getElementById('extendCost').textContent='₮'+c.toLocaleString();
}
function confirmExtend(){
  if(!activeSession)return;
  closeModal('extendModal');
  showToast('Энэ хувилбарт төлбөр бодит хугацаагаар автоматаар тооцогдоно','info');
  renderHomeSession();
}

// ── TOPUP ──────────────────────────────────────────────────
function openTopupModal(){
  selectedTopupAmount=5000;
  selectedTopupMethod=1;
  document.getElementById('topupAmt').textContent='₮5,000';
  document.querySelectorAll('.topup-chip').forEach(c=>c.classList.remove('sel'));
  document.getElementById('tc5').classList.add('sel');
  [1,2,3].forEach(i=>document.getElementById('tpm'+i)?.classList.toggle('sel',i===1));
  openModal('topupModal');
}
function selectTopup(amt,el){
  selectedTopupAmount=amt;
  document.getElementById('topupAmt').textContent='₮'+amt.toLocaleString();
  document.querySelectorAll('.topup-chip').forEach(c=>c.classList.remove('sel'));
  el.classList.add('sel');
}
function selectTopupMethod(n){
  selectedTopupMethod=n;
  [1,2,3].forEach(i=>document.getElementById('tpm'+i)?.classList.toggle('sel',i===n));
}
function confirmTopup(){
  walletBalance+=selectedTopupAmount;
  updateWalletDisplay();
  persistAppState();
  closeModal('topupModal');
  showToast('✓ ₮'+selectedTopupAmount.toLocaleString()+' амжилттай цэнэглэгдлээ!');
}
function updateWalletDisplay(){
  const v='₮'+walletBalance.toLocaleString();
  ['walletBal','walletBalFull'].forEach(id=>{
    const el=document.getElementById(id);
    if(el)el.textContent=v;
  });
}

function updateProfileStats(){
  const paidItems=historyData.filter(h=>h.status==='paid');
  const parksEl=document.getElementById('statParks');
  const hoursEl=document.getElementById('statHours');
  const spentEl=document.getElementById('statSpent');
  if(parksEl) parksEl.textContent=historyData.filter(h=>h.status!=='cancelled').length;
  if(hoursEl){
    const totalMinutes=paidItems.reduce((sum,item)=>{
      const txt=(item.duration||'').toString();
      const hrs=(txt.match(/(\d+)ц/)||[])[1];
      const mins=(txt.match(/(\d+)\s*мин/)||[])[1];
      return sum + (hrs?parseInt(hrs,10)*60:0) + (mins?parseInt(mins,10):0);
    },0);
    const wholeHours=Math.floor(totalMinutes/60);
    const remMins=totalMinutes%60;
    hoursEl.textContent=wholeHours>0 ? `${wholeHours}ц${remMins?` ${remMins}м`:''}` : `${Math.max(1,remMins)}м`;
  }
  if(spentEl){
    const totalSpent=paidItems.reduce((sum,item)=>sum+parseInt((item.amount||'0').replace(/[^0-9]/g,''))||0,0);
    spentEl.textContent='₮'+(totalSpent>=1000 ? `${(totalSpent/1000).toFixed(totalSpent>=10000?0:1)}К` : totalSpent.toLocaleString());
  }
}


function renderProfileHeader(){
  const avatar=document.getElementById('profileAvatar');
  const nameEl=document.getElementById('profileName');
  const emailEl=document.getElementById('profileEmail');
  const badgeEl=document.getElementById('profileBadge');
  const initial=((userProfile.name||'Б').trim()[0]||'Б').toUpperCase();
  if(avatar) avatar.textContent=initial;
  if(nameEl) nameEl.textContent=userProfile.name||'Хэрэглэгч';
  if(emailEl) emailEl.textContent=userProfile.email||'email@example.mn';
  if(badgeEl) badgeEl.textContent=userProfile.badge||'⭐ Premium гишүүн';
}
function renderVehicles(){
  const list=document.getElementById('vehList');
  if(!list) return;
  if(!vehicles.length){
    list.innerHTML='<div class="empty-mini">Машин бүртгэгдээгүй байна. Дээрх “Нэмэх” товчоор шинэ машин оруулна уу.</div>';
    return;
  }
  list.innerHTML=vehicles.map(v=>`<div class="veh-item" onclick="setDefaultVehicle(${v.id})">
      <div class="veh-icon"><svg width="20" height="20" style="color:${v.isDefault?'var(--green)':'var(--text2)'}"><use href="#ic-car"/></svg></div>
      <div class="veh-body"><div class="veh-plate">${v.plate}</div><div class="veh-name">${v.name}</div></div>
      ${v.isDefault?'<span class="veh-default">Үндсэн</span>':'<svg width="16" height="16" style="color:var(--text3)"><use href="#ic-chevron"/></svg>'}
    </div>`).join('');
}
function renderVehicleSelector(){
  const holder=document.querySelector('.vehicle-selector');
  if(!holder) return;
  if(!vehicles.length){
    holder.innerHTML='<div class="empty-mini" style="width:100%">Профайл дээрээс эхлээд машинаа нэмнэ үү.</div>';
    return;
  }
  holder.innerHTML=vehicles.map(v=>`<div class="v-chip ${v.id===selectedVehicleId?'selected':''}" data-vehicle-id="${v.id}" onclick="selectVehicle(${v.id})">
      <svg width="16" height="16" style="color:${v.id===selectedVehicleId?'var(--green)':'var(--text2)'}"><use href="#ic-car"/></svg>
      <div>
        <div class="v-chip-plate">${v.plate}</div>
        <div style="font-size:10px;color:var(--text2);font-weight:600;margin-top:2px">${v.isDefault?'Үндсэн машин':'Машин'}</div>
      </div>
    </div>`).join('');
}
function setDefaultVehicle(id){
  vehicles=vehicles.map(v=>({...v,isDefault:v.id===id}));
  selectedVehicleId=id;
  renderVehicles();
  renderVehicleSelector();
  persistAppState();
  showToast('Үндсэн машин шинэчлэгдлээ','info');
}
function openProfileEditModal(){
  document.getElementById('editProfileName').value=userProfile.name||'';
  document.getElementById('editProfileEmail').value=userProfile.email||'';
  openModal('profileEditModal');
}
function saveProfileEdit(){
  const name=document.getElementById('editProfileName').value.trim();
  const email=document.getElementById('editProfileEmail').value.trim();
  if(!name){showToast('Нэр оруулна уу',true);return;}
  if(!/^\S+@\S+\.\S+$/.test(email)){showToast('Зөв имэйл оруулна уу',true);return;}
  userProfile={...userProfile,name,email};
  renderProfileHeader();
  persistAppState();
  closeModal('profileEditModal');
  showToast('Профайл шинэчлэгдлээ');
}
function saveVehicle(){
  const plate=document.getElementById('newVehiclePlate').value.trim().toUpperCase();
  const name=document.getElementById('newVehicleName').value.trim();
  if(plate.length<4){showToast('Зөв улсын дугаар оруулна уу',true);return;}
  if(!name){showToast('Машины тайлбар оруулна уу',true);return;}
  const newVehicle={id:Date.now(),plate,name,isDefault:vehicles.length===0};
  vehicles.unshift(newVehicle);
  if(newVehicle.isDefault) selectedVehicleId=newVehicle.id;
  renderVehicles();
  renderVehicleSelector();
  persistAppState();
  closeModal('addVehicleModal');
  showToast('Шинэ машин нэмэгдлээ');
}
function persistAppState(){
  const snapshot={
    activeSession,walletBalance,sessionSeconds,selectedPayMethod,isDark,selectedTopupAmount,
    selectedTopupMethod,mapLayer,unreadCount,selectedVehicleId,userProfile,vehicles,historyData
  };
  try{ localStorage.setItem(APP_STORAGE_KEY, JSON.stringify(snapshot)); }catch(e){}
}
function restoreAppState(){
  try{
    const raw=localStorage.getItem(APP_STORAGE_KEY);
    if(!raw) return;
    const saved=JSON.parse(raw);
    if(typeof saved.walletBalance==='number') walletBalance=saved.walletBalance;
    if(saved.activeSession) activeSession=saved.activeSession;
    if(typeof saved.sessionSeconds==='number') sessionSeconds=saved.sessionSeconds;
    if(typeof saved.selectedPayMethod==='number') selectedPayMethod=saved.selectedPayMethod;
    if(typeof saved.isDark==='boolean') isDark=saved.isDark;
    if(typeof saved.selectedTopupAmount==='number') selectedTopupAmount=saved.selectedTopupAmount;
    if(typeof saved.selectedTopupMethod==='number') selectedTopupMethod=saved.selectedTopupMethod;
    if(typeof saved.mapLayer==='string') mapLayer=saved.mapLayer;
    if(typeof saved.unreadCount==='number') unreadCount=saved.unreadCount;
    if(typeof saved.selectedVehicleId==='number') selectedVehicleId=saved.selectedVehicleId;
    if(saved.userProfile) userProfile={...userProfile,...saved.userProfile};
    if(Array.isArray(saved.vehicles) && saved.vehicles.length) vehicles=saved.vehicles;
    if(Array.isArray(saved.historyData) && saved.historyData.length){
      historyData.splice(0, historyData.length, ...saved.historyData);
    }
  }catch(e){}
}

// ── HISTORY ────────────────────────────────────────────────
const statusLabel={paid:'Дууссан',active:'Идэвхтэй',cancelled:'Цуцлагдсан'};
const statusIcons={
  paid:`<svg width="16" height="16" style="color:var(--green)"><use href="#ic-check"/></svg>`,
  active:`<svg width="16" height="16" style="color:var(--blue)"><use href="#ic-clock"/></svg>`,
  cancelled:`<svg width="16" height="16" style="color:var(--red)"><use href="#ic-close"/></svg>`
};
function histItemHTML(h){
  return`<div class="hist-item" onclick="histItemClick('${h.id}')">
    <div class="hist-icon ${h.status}">${statusIcons[h.status]||statusIcons.paid}</div>
    <div class="hist-body">
      <div class="hist-name">${h.name}</div>
      <div class="hist-date">${h.date}</div>
      <div class="hist-meta">
        <svg width="10" height="10" style="color:var(--text3)"><use href="#ic-clock"/></svg>
        ${h.duration}
      </div>
    </div>
    <div class="hist-right">
      <div class="hist-amount">${h.amount}</div>
      <div class="hist-status ${h.status}">${statusLabel[h.status]||'—'}</div>
    </div>
  </div>`;
}
function histItemClick(id){
  showToast('Дэлгэрэнгүй мэдээлэл удахгүй!','info');
}
function renderHistory(filter){
  const list=document.getElementById('histList');
  const fd=filter==='all'?historyData:historyData.filter(h=>h.status===filter);
  if(!fd.length){
    list.innerHTML=`<div class="empty-state">
      <div class="empty-icon"><svg width="28" height="28" style="color:var(--text3)"><use href="#ic-history"/></svg></div>
      <p>Мэдээлэл олдсонгүй</p>
      <small>Энэ ангилалд бүртгэл байхгүй байна</small>
    </div>`;
    return;
  }
  list.innerHTML=fd.map(h=>histItemHTML(h)).join('');
}
function filterHistory(filter,el){
  document.querySelectorAll('.ftab').forEach(t=>t.classList.remove('active'));
  el.classList.add('active');
  renderHistory(filter);
}

// ── MAP ────────────────────────────────────────────────────
function mapPinClick(name,dist,price,avail,total){
  if(avail>0) openParkModal(name,name+' хаяг, УБ','₮'+price+'/цаг',avail,total);
  else showToast('Энэ зогсоол бүрэн дүүрсэн байна',true);
}
function setMapLayer(layer){
  mapLayer=layer;
  document.getElementById('mlStd').classList.toggle('active',layer==='std');
  document.getElementById('mlSat').classList.toggle('active',layer==='sat');
  showToast(layer==='std'?'Стандарт харагдац':'Хиймэл зургийн харагдац','info');
}
function handleMapSearch(val){
  const clear=document.getElementById('mapSearchClear');
  const res=document.getElementById('searchResults');
  if(val.length>0){
    clear.classList.add('show');
    // Filter and show results
    const items=res.querySelectorAll('.sr-item');
    let hasResult=false;
    items.forEach(item=>{
      const name=item.querySelector('.sr-name').textContent.toLowerCase();
      const show=name.includes(val.toLowerCase());
      item.style.display=show?'flex':'none';
      if(show)hasResult=true;
    });
    res.classList.toggle('open',hasResult||val.length>0);
  } else {
    clear.classList.remove('show');
    res.classList.remove('open');
  }
}
function clearMapSearch(){
  document.getElementById('mapSearchInput').value='';
  document.getElementById('mapSearchClear').classList.remove('show');
  document.getElementById('searchResults').classList.remove('open');
}
function selectSearchResult(name,addr,price,avail,total){
  clearMapSearch();
  openParkModal(name,addr,price,avail,total);
}

// ── NOTIFICATION ───────────────────────────────────────────
function openNotifPanel(){
  document.getElementById('notifPanel').classList.add('open');
}
function closeNotifPanel(){
  document.getElementById('notifPanel').classList.remove('open');
}
function markRead(el){
  el.classList.remove('unread');
  const dot=el.querySelector('.unread-dot');
  if(dot)dot.style.display='none';
}
function markAllRead(){
  document.querySelectorAll('.notif-item.unread').forEach(item=>{
    item.classList.remove('unread');
    const dot=item.querySelector('.unread-dot');
    if(dot)dot.style.display='none';
  });
  showToast('Бүгд уншигдсан гэж тэмдэглэгдлээ','info');
}
function openNotifSettings(){
  showToast('Мэдэгдлийн тохиргоо удахгүй!','info');
}

// ── LOGOUT ─────────────────────────────────────────────────
function confirmLogout(){openModal('logoutModal');}
function doLogout(){
  closeModal('logoutModal');
  showToast('Амжилттай гарлаа 👋','info');
}

// ── COUPON ─────────────────────────────────────────────────
function openCoupons(){showToast('2 идэвхтэй купон байна! Удахгүй нэмэгдэнэ.','info');}

// ── ADD VEHICLE ────────────────────────────────────────────
function openAddVehicle(){
  document.getElementById('newVehiclePlate').value='';
  document.getElementById('newVehicleName').value='';
  openModal('addVehicleModal');
}

// ── MODAL HELPERS ──────────────────────────────────────────
function openModal(id){document.getElementById(id).classList.add('open');}
function closeModal(id){document.getElementById(id).classList.remove('open');}

// ── TOAST ──────────────────────────────────────────────────
function showToast(msg, type=false){
  const t=document.getElementById('toast');
  t.textContent=msg;
  t.className='toast show'+(type===true?' error':type==='info'?' info':'');
  clearTimeout(t._timer);
  t._timer=setTimeout(()=>t.classList.remove('show'),3000);
}

// ── INIT ───────────────────────────────────────────────────
renderHomeSession();
updateProfileStats();
renderHistory('all');

// Close modal on overlay click
document.querySelectorAll('.modal-overlay').forEach(overlay=>{
  overlay.addEventListener('click',(e)=>{
    if(e.target===overlay) overlay.classList.remove('open');
  });
});

// Ripple effect on buttons
document.querySelectorAll('.btn,.tab,.nearby-card,.p-item,.hist-item,.veh-item,.menu-item,.wc-btn').forEach(el=>{
  el.addEventListener('click',function(e){
    const r=document.createElement('div');
    r.className='ripple';
    const rect=this.getBoundingClientRect();
    const size=Math.max(rect.width,rect.height)*2;
    r.style.cssText=`width:${size}px;height:${size}px;left:${e.clientX-rect.left-size/2}px;top:${e.clientY-rect.top-size/2}px;`;
    this.style.position='relative';
    this.style.overflow='hidden';
    this.appendChild(r);
    setTimeout(()=>r.remove(),600);
  });
});


// ── BACKEND INTEGRATION LAYER ─────────────────────────────
const API_BASE='http://localhost:3000/api';

function authToken(){
  return localStorage.getItem('parkgo_exact_token') || localStorage.getItem('parkgo_v3_token') || '';
}
async function apiRequest(path, options={}){
  const headers={ 'Content-Type':'application/json', ...(options.headers||{}) };
  const token=authToken();
  if(token) headers.Authorization='Bearer '+token;
  const res=await fetch(API_BASE+path,{...options,headers});
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.message || 'API алдаа гарлаа');
  return data;
}
function setLoggedUser(user){
  try{
    localStorage.setItem('parkgo_exact_user', JSON.stringify(user));
  }catch(e){}
}
function parseAmountText(amountText){
  return Number(String(amountText||'0').replace(/[^\d]/g,'')) || 0;
}
function computeDurationText(startTime){
  const totalSeconds=Math.max(0, Math.floor((Date.now()-new Date(startTime).getTime())/1000));
  return formatDuration(totalSeconds);
}
function applyServerState(payload){
  if(!payload) return;
  if(typeof payload.walletBalance==='number') walletBalance=payload.walletBalance;
  if(typeof payload.selectedPayMethod==='number') selectedPayMethod=payload.selectedPayMethod;
  if(typeof payload.selectedTopupAmount==='number') selectedTopupAmount=payload.selectedTopupAmount;
  if(typeof payload.selectedTopupMethod==='number') selectedTopupMethod=payload.selectedTopupMethod;
  if(typeof payload.mapLayer==='string') mapLayer=payload.mapLayer;
  if(typeof payload.unreadCount==='number') unreadCount=payload.unreadCount;
  if(typeof payload.isDark==='boolean') isDark=payload.isDark;
  if(typeof payload.selectedVehicleId==='number') selectedVehicleId=payload.selectedVehicleId;
  if(payload.userProfile) userProfile={...userProfile, ...payload.userProfile};
  if(Array.isArray(payload.vehicles)) vehicles = payload.vehicles;
  if(Array.isArray(payload.historyData)){
    historyData.splice(0, historyData.length, ...payload.historyData);
  }
  if(payload.activeSession===null || payload.activeSession){
    activeSession = payload.activeSession;
  }
}
async function bootstrapFromBackend(){
  try{
    const data=await apiRequest('/app-state');
    applyServerState(data);
    renderProfileHeader();
    renderVehicles();
    renderVehicleSelector();
    updateWalletDisplay();
    updateProfileStats();
    renderHistory('all');
    renderHomeSession();
    applyTheme();
    const histDot=document.getElementById('histDot');
    if(histDot) histDot.classList.toggle('show', unreadCount>0);
  }catch(err){
    showToast('Backend холболт амжилтгүй: '+err.message, true);
  }
}

// override noisy local persistence
persistAppState=function(){
  try{
    localStorage.setItem('parkgo_exact_theme', JSON.stringify({isDark}));
  }catch(e){}
};

restoreAppState=async function(){
  try{
    const raw=localStorage.getItem('parkgo_exact_theme');
    if(raw){
      const saved=JSON.parse(raw);
      if(typeof saved.isDark==='boolean') isDark=saved.isDark;
    }
  }catch(e){}
  await bootstrapFromBackend();
};

toggleTheme=async function(){
  isDark=!isDark;
  applyTheme();
  persistAppState();
  try{
    await apiRequest('/settings', {method:'PUT', body:JSON.stringify({isDark})});
  }catch(e){}
};

saveProfileEdit=async function(){
  const name=document.getElementById('editProfileName').value.trim();
  const email=document.getElementById('editProfileEmail').value.trim();
  if(!name){showToast('Нэр оруулна уу',true);return;}
  if(!/^\S+@\S+\.\S+$/.test(email)){showToast('Зөв имэйл оруулна уу',true);return;}
  try{
    const data=await apiRequest('/profile',{method:'PUT', body:JSON.stringify({name,email,badge:userProfile.badge})});
    userProfile={...userProfile,...data.userProfile};
    setLoggedUser({name:userProfile.name,email:userProfile.email});
    renderProfileHeader();
    closeModal('profileEditModal');
    showToast('Профайл шинэчлэгдлээ');
  }catch(err){ showToast(err.message,true); }
};

saveVehicle=async function(){
  const plate=document.getElementById('newVehiclePlate').value.trim().toUpperCase();
  const name=document.getElementById('newVehicleName').value.trim();
  if(plate.length<4){showToast('Зөв улсын дугаар оруулна уу',true);return;}
  if(!name){showToast('Машины тайлбар оруулна уу',true);return;}
  try{
    const data=await apiRequest('/vehicles',{method:'POST', body:JSON.stringify({plate,name})});
    vehicles=data.vehicles;
    selectedVehicleId=data.selectedVehicleId;
    renderVehicles();
    renderVehicleSelector();
    closeModal('addVehicleModal');
    showToast('Шинэ машин нэмэгдлээ');
  }catch(err){ showToast(err.message,true); }
};

setDefaultVehicle=async function(id){
  try{
    const data=await apiRequest('/vehicles/default',{method:'PUT', body:JSON.stringify({id})});
    vehicles=data.vehicles;
    selectedVehicleId=data.selectedVehicleId;
    renderVehicles();
    renderVehicleSelector();
    showToast('Үндсэн машин солигдлоо');
  }catch(err){ showToast(err.message,true); }
};

confirmTopup=async function(){
  try{
    const data=await apiRequest('/wallet/topup',{method:'POST', body:JSON.stringify({amount:selectedTopupAmount, method:selectedTopupMethod})});
    walletBalance=data.walletBalance;
    updateWalletDisplay();
    closeModal('topupModal');
    showToast('✓ ₮'+selectedTopupAmount.toLocaleString()+' амжилттай цэнэглэгдлээ!');
  }catch(err){ showToast(err.message,true); }
};

startParking=async function(){
  if(!currentPmName)return;
  const slots=['A-12','B-07','C-03','D-15','A-04','B-21','C-08'];
  const vehicle=(vehicles.find(v=>v.id===selectedVehicleId) || vehicles.find(v=>v.isDefault) || vehicles[0] || null);
  try{
    const payload={
      name:currentPmName,
      addr:currentPmAddr,
      pricePerHour:currentPmPrice,
      slot:slots[Math.floor(Math.random()*slots.length)],
      vehicleId:vehicle?.id||null
    };
    const data=await apiRequest('/session/start',{method:'POST', body:JSON.stringify(payload)});
    activeSession=data.activeSession;
    if(Array.isArray(data.historyData)){
      historyData.splice(0, historyData.length, ...data.historyData);
    }
    sessionSeconds=0;
    closeModal('parkModal');
    showToast('✓ Зогсоолд орлоо. Төлбөр хугацаагаар бодогдоно!');
    document.getElementById('histDot')?.classList.add('show');
    updateProfileStats();
    renderHomeSession();
    setTimeout(()=>{goTab('home');},300);
  }catch(err){ showToast(err.message,true); }
};

confirmPayment=async function(){
  try{
    const data=await apiRequest('/session/stop',{method:'POST', body:JSON.stringify({payMethod:selectedPayMethod})});
    walletBalance=data.walletBalance;
    activeSession=null;
    sessionSeconds=0;
    if(Array.isArray(data.historyData)){
      historyData.splice(0, historyData.length, ...data.historyData);
    }
    updateWalletDisplay();
    if(sessionTimer)clearInterval(sessionTimer);
    closeModal('payModal');
    updateDynamicIsland(false);
    updateProfileStats();
    showToast('✓ Төлбөр амжилттай төлөгдлөө!');
    setTimeout(()=>{ renderHistory('all'); renderHomeSession(); },400);
  }catch(err){ showToast(err.message,true); }
};

cancelParking=async function(){
  try{
    const data=await apiRequest('/session/cancel',{method:'POST'});
    activeSession=null;
    sessionSeconds=0;
    if(Array.isArray(data.historyData)){
      historyData.splice(0, historyData.length, ...data.historyData);
    }
    if(sessionTimer)clearInterval(sessionTimer);
    closeModal('cancelModal');
    updateDynamicIsland(false);
    updateProfileStats();
    renderHistory('all');
    renderHomeSession();
    showToast('Зогсоол цуцлагдлаа','info');
  }catch(err){ showToast(err.message,true); }
};

markAllRead=async function(){
  document.querySelectorAll('.notif-item.unread').forEach(item=>{
    item.classList.remove('unread');
    const dot=item.querySelector('.unread-dot');
    if(dot)dot.style.display='none';
  });
  unreadCount=0;
  document.getElementById('histDot')?.classList.remove('show');
  try{ await apiRequest('/notifications/read-all',{method:'POST'}); }catch(e){}
  showToast('Бүгд уншигдсан гэж тэмдэглэгдлээ','info');
};

doLogout=function(){
  closeModal('logoutModal');
  localStorage.removeItem('parkgo_exact_token');
  localStorage.removeItem('parkgo_exact_user');
  localStorage.removeItem('parkgo_v3_token');
  localStorage.removeItem('parkgo_v3_user');
  showToast('Амжилттай гарлаа 👋','info');
  setTimeout(()=>location.href='login.html',400);
};

// bootstrap after original init
setTimeout(()=>{ restoreAppState(); }, 0);
