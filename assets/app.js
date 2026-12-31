
const API='https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=24h,7d';
const PAPRIKA_API='https://api.coinpaprika.com/v1/tickers?limit=100';
let coins=[],sortKey='market_cap',sortDir=-1,vndRate=25000,currency=localStorage.getItem('coinpulsehub-currency')||'usd',watchOnly=false;
let watchlist=new Set(JSON.parse(localStorage.getItem('coinpulsehub-watchlist')||'[]'));
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=(usd,digits)=>{if(usd==null)return '—';const v=currency==='vnd'?usd*vndRate:usd;return currency==='vnd'?Math.round(v).toLocaleString('en-US')+' ₫':'$'+Number(v).toLocaleString('en-US',{maximumFractionDigits:digits,minimumFractionDigits:digits})};
const priceFmt=usd=>money(usd,usd<0.01?8:usd<1?6:2);
const compact=usd=>{if(usd==null)return '—';const v=currency==='vnd'?usd*vndRate:usd;return (currency==='vnd'?'':'$')+Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(v)+(currency==='vnd'?' ₫':'')};
const pct=n=>n==null?'—':`<span class="${n>=0?'pos':'neg'}">${n>=0?'▲':'▼'} ${Math.abs(n).toFixed(2)}%</span>`;
const demo=[['bitcoin','Bitcoin','btc',97000,2.1,5.4,1900000000000,45000000000],['ethereum','Ethereum','eth',3400,1.4,3.2,410000000000,18000000000],['solana','Solana','sol',210,-1.2,8.1,100000000000,3500000000],['dogecoin','Dogecoin','doge',0.32,6.8,-2.4,47000000000,2100000000],['cardano','Cardano','ada',0.95,-3.6,1.8,33000000000,900000000]].map((a,i)=>({id:a[0],name:a[1],symbol:a[2],image:'',current_price:a[3],price_change_percentage_24h_in_currency:a[4],price_change_percentage_7d_in_currency:a[5],market_cap:a[6],total_volume:a[7],market_cap_rank:i+1,sparkline_in_7d:{price:[a[3]*.95,a[3]*.98,a[3]*.97,a[3]]}}));
const fromPaprika=list=>list.map(c=>{const q=c.quotes?.USD||{};return{id:c.id,name:c.name,symbol:String(c.symbol||'').toLowerCase(),image:'',current_price:q.price??null,price_change_percentage_24h_in_currency:q.percent_change_24h??null,price_change_percentage_7d_in_currency:q.percent_change_7d??null,market_cap:q.market_cap??null,total_volume:q.volume_24h??null,market_cap_rank:c.rank??null,sparkline_in_7d:{price:[]}};});
async function load(){
 $('status').textContent='Loading live prices…';
 try{
  const r=await fetch(API);if(!r.ok)throw new Error(r.status===429?'CoinGecko rate limit reached.':'CoinGecko unavailable.');
  const data=await r.json();if(!Array.isArray(data)||!data.length)throw new Error('CoinGecko returned no data.');
  coins=data;$('status').textContent='Live data from CoinGecko · Updated '+new Date().toLocaleTimeString();
 }catch(geckoError){
  try{
   const r=await fetch(PAPRIKA_API);if(!r.ok)throw new Error('CoinPaprika unavailable.');
   const data=await r.json();if(!Array.isArray(data)||!data.length)throw new Error('CoinPaprika returned no data.');
   coins=fromPaprika(data);$('status').textContent='Live data from CoinPaprika (CoinGecko unavailable) · Updated '+new Date().toLocaleTimeString();
  }catch(paprikaError){
   coins=demo;$('status').textContent='Live price APIs unavailable. Showing clearly labeled demo fallback data.';
  }
 }
 fillConverter();renderAll();
}
function renderAll(){renderStats();renderMovers();render();}
function renderStats(){
 const cap=coins.reduce((s,c)=>s+(c.market_cap||0),0),vol=coins.reduce((s,c)=>s+(c.total_volume||0),0),btc=coins.find(c=>c.id==='bitcoin'||c.symbol==='btc');
 $('statCap').textContent=compact(cap);$('statVol').textContent=compact(vol);
 $('statDom').textContent=btc&&cap?(btc.market_cap/cap*100).toFixed(1)+'%':'—';
 $('statCount').textContent=coins.length;
 $('currencyBadge').textContent='Prices in '+currency.toUpperCase();
 $('curUsd').classList.toggle('active',currency==='usd');$('curVnd').classList.toggle('active',currency==='vnd');
}
function moverItem(c){return `<li><span class="mover-name">${c.image?`<img src="${esc(c.image)}" alt="" loading="lazy">`:''}${esc(c.name)} <small>${esc(c.symbol)}</small></span><span>${pct(c.price_change_percentage_24h_in_currency)}</span></li>`}
function renderMovers(){
 const valid=coins.filter(c=>c.price_change_percentage_24h_in_currency!=null);
 $('gainers').innerHTML=[...valid].sort((a,b)=>b.price_change_percentage_24h_in_currency-a.price_change_percentage_24h_in_currency).slice(0,5).map(moverItem).join('')||'<li>No data yet.</li>';
 $('losers').innerHTML=[...valid].sort((a,b)=>a.price_change_percentage_24h_in_currency-b.price_change_percentage_24h_in_currency).slice(0,5).map(moverItem).join('')||'<li>No data yet.</li>';
}
function render(){
 const q=$('search').value.toLowerCase().trim();
 let rows=coins.filter(c=>(!watchOnly||watchlist.has(c.id))&&(c.name.toLowerCase().includes(q)||c.symbol.toLowerCase().includes(q)));
 rows.sort((a,b)=>((a[sortKey]||0)-(b[sortKey]||0))*sortDir);
 $('rows').innerHTML=rows.map(c=>`<tr><td><button class="star ${watchlist.has(c.id)?'on':''}" type="button" data-watch="${esc(c.id)}" aria-label="Toggle ${esc(c.name)} watchlist">${watchlist.has(c.id)?'★':'☆'}</button></td><td>${c.market_cap_rank||'—'}</td><td><span class="coin">${c.image?`<img src="${esc(c.image)}" alt="${esc(c.name)} logo" loading="lazy">`:''}${esc(c.name)} <span class="symbol">${esc(c.symbol)}</span></span></td><td><strong>${priceFmt(c.current_price)}</strong></td><td>${pct(c.price_change_percentage_24h_in_currency)}</td><td>${pct(c.price_change_percentage_7d_in_currency)}</td><td>${compact(c.market_cap)}</td><td>${compact(c.total_volume)}</td><td><button type="button" data-chart="${esc(c.id)}">Chart</button></td></tr>`).join('')||`<tr><td colspan="9">${watchOnly?'Your watchlist is empty. Tap ☆ beside a coin to save it.':'No coins found.'}</td></tr>`;
 document.querySelectorAll('[data-watch]').forEach(b=>b.onclick=()=>toggleWatch(b.dataset.watch));
 document.querySelectorAll('[data-chart]').forEach(b=>b.onclick=()=>showCoin(b.dataset.chart));
}
function toggleWatch(id){watchlist.has(id)?watchlist.delete(id):watchlist.add(id);localStorage.setItem('coinpulsehub-watchlist',JSON.stringify([...watchlist]));render();}
function fillConverter(){
 const selected=$('coinSelect').value;
 $('coinSelect').innerHTML=coins.map(c=>`<option value="${esc(c.id)}">${esc(c.name)} (${esc(c.symbol.toUpperCase())})</option>`).join('');
 if(selected&&coins.some(c=>c.id===selected))$('coinSelect').value=selected;
 convert();
}
function convert(){
 const c=coins.find(x=>x.id===$('coinSelect').value);if(!c)return;
 const amount=parseFloat($('amount').value)||0,usd=amount*c.current_price;
 $('convertResult').textContent=`$${usd.toLocaleString('en-US',{maximumFractionDigits:2})} · ${Math.round(usd*vndRate).toLocaleString('en-US')} VND`;
}
async function loadVnd(){
 try{const r=await fetch('https://api.exchangerate.host/latest?base=USD&symbols=VND');const j=await r.json();if(j.rates?.VND)vndRate=j.rates.VND;}catch(e){}
 $('vndRate').value=Math.round(vndRate);
}
function showCoin(id){
 const c=coins.find(x=>x.id===id);if(!c)return;
 $('modalTitle').textContent=`${c.name} (${c.symbol.toUpperCase()})`;
 $('modalBody').innerHTML=`<p><strong>${priceFmt(c.current_price)}</strong> · 24h ${pct(c.price_change_percentage_24h_in_currency)} · 7d ${pct(c.price_change_percentage_7d_in_currency)}</p><p>Market cap ${compact(c.market_cap)} · Volume ${compact(c.total_volume)}</p>${c.sparkline_in_7d?.price?.length?'':'<p>7-day chart unavailable from the current data source.</p>'}`;
 $('modal').classList.add('open');drawSpark(c.sparkline_in_7d?.price||[]);
}
function drawSpark(data){
 const cv=$('spark'),ctx=cv.getContext('2d');cv.width=Math.max(600,cv.clientWidth*2);cv.height=440;ctx.clearRect(0,0,cv.width,cv.height);
 if(data.length<2)return;const min=Math.min(...data),max=Math.max(...data);
 ctx.beginPath();data.forEach((v,i)=>{const x=i/(data.length-1)*cv.width,y=cv.height-((v-min)/(max-min||1))*(cv.height-40)-20;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
 ctx.strokeStyle=data.at(-1)>=data[0]?'#059669':'#dc2626';ctx.lineWidth=5;ctx.stroke();
}
document.querySelectorAll('th[data-sort]').forEach(th=>th.onclick=()=>{const k=th.dataset.sort;sortDir=sortKey===k?-sortDir:(k==='market_cap_rank'?1:-1);sortKey=k;render()});
$('search').oninput=render;$('refresh').onclick=load;$('amount').oninput=convert;$('coinSelect').onchange=convert;
$('vndRate').oninput=e=>{vndRate=parseFloat(e.target.value)||25000;convert();if(currency==='vnd')renderAll();};
$('curUsd').onclick=()=>{currency='usd';localStorage.setItem('coinpulsehub-currency',currency);renderAll();};
$('curVnd').onclick=()=>{currency='vnd';localStorage.setItem('coinpulsehub-currency',currency);renderAll();};
$('watchOnly').onclick=()=>{watchOnly=!watchOnly;$('watchOnly').setAttribute('aria-pressed',watchOnly);render();};
$('closeModal').onclick=()=>$('modal').classList.remove('open');
$('modal').onclick=e=>{if(e.target.id==='modal')e.target.classList.remove('open')};
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('modal').classList.remove('open')});
const savedTheme=localStorage.getItem('coinpulsehub-theme')||localStorage.getItem('coinscope-theme');
if(savedTheme)document.documentElement.dataset.theme=savedTheme;
else if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark';
$('theme').onclick=()=>{const n=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=n;localStorage.setItem('coinpulsehub-theme',n)};
loadVnd().then(load);setInterval(load,60000);
