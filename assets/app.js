
const API='https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=24h,7d';
const PAPRIKA_API='https://api.coinpaprika.com/v1/tickers?limit=100';
const CURRENCIES=['USD','VND','EUR','GBP','JPY','KRW','CNY','INR','AUD','CAD','SGD','THB','PHP','IDR'];
let coins=[],sortKey='market_cap',sortDir=-1,rates={USD:1,VND:26300,EUR:.85,GBP:.74,JPY:157,KRW:1450,CNY:7,INR:90,AUD:1.54,CAD:1.37,SGD:1.29,THB:31.5,PHP:59,IDR:16800},ratesLive=false,currency=(localStorage.getItem('coinpulsehub-currency')||'USD').toUpperCase(),watchOnly=false;
if(!CURRENCIES.includes(currency))currency='USD';
let watchlist=new Set(JSON.parse(localStorage.getItem('coinpulsehub-watchlist')||'[]'));
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fx=()=>rates[currency]||1;
const money=(usd,digits)=>usd==null?'—':Intl.NumberFormat('en-US',{style:'currency',currency,minimumFractionDigits:digits,maximumFractionDigits:digits}).format(usd*fx());
const priceFmt=usd=>{if(usd==null)return '—';const v=Math.abs(usd*fx());if(v>=1000000)return Intl.NumberFormat('en-US',{style:'currency',currency,notation:'compact',maximumFractionDigits:2}).format(usd*fx());return money(usd,v<0.01?8:v<1?6:v<100?4:2)};
const compact=usd=>usd==null?'—':Intl.NumberFormat('en-US',{style:'currency',currency,notation:'compact',maximumFractionDigits:2}).format(usd*fx());
const pct=n=>n==null?'—':`<span class="${n>=0?'pos':'neg'}">${n>=0?'+':'−'}${Math.abs(n).toFixed(2)}%</span>`;
const demo=[['bitcoin','Bitcoin','btc',97000,2.1,5.4,1900000000000,45000000000],['ethereum','Ethereum','eth',3400,1.4,3.2,410000000000,18000000000],['solana','Solana','sol',210,-1.2,8.1,100000000000,3500000000],['dogecoin','Dogecoin','doge',0.32,6.8,-2.4,47000000000,2100000000],['cardano','Cardano','ada',0.95,-3.6,1.8,33000000000,900000000]].map((a,i)=>({id:a[0],name:a[1],symbol:a[2],image:'',current_price:a[3],price_change_percentage_24h_in_currency:a[4],price_change_percentage_7d_in_currency:a[5],market_cap:a[6],total_volume:a[7],market_cap_rank:i+1,sparkline_in_7d:{price:[a[3]*.95,a[3]*.98,a[3]*.97,a[3]]}}));
const fromPaprika=list=>list.map(c=>{const q=c.quotes?.USD||{};return{id:c.id,name:c.name,symbol:String(c.symbol||'').toLowerCase(),image:'',current_price:q.price??null,price_change_percentage_24h_in_currency:q.percent_change_24h??null,price_change_percentage_7d_in_currency:q.percent_change_7d??null,market_cap:q.market_cap??null,total_volume:q.volume_24h??null,market_cap_rank:c.rank??null,sparkline_in_7d:{price:[]}};});
async function load(){
 $('status').textContent='Loading live prices…';
 try{
  const r=await fetch(API);if(!r||!r.ok)throw new Error(r&&r.status===429?'CoinGecko rate limit reached.':'CoinGecko unavailable.');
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
 $('currencyBadge').textContent='Prices in '+currency;
 $('currencySelect').value=currency;$('rateLabel').textContent='USD to '+currency+' rate';if(document.activeElement!==$('fxRate'))$('fxRate').value=fx();
 $('rateNote').textContent=ratesLive?'Exchange rates from ExchangeRate-API.':'Exchange-rate API unavailable; using approximate fallback rates.';
}
function moverItem(c){return `<li><span class="mover-name">${c.image?`<img src="${esc(c.image)}" alt="" loading="lazy">`:''}${esc(c.name)} <small>${esc(c.symbol)}</small></span><span>${priceFmt(c.current_price)} · ${pct(c.price_change_percentage_24h_in_currency)}</span></li>`}
function renderMovers(){
 const valid=coins.filter(c=>c.price_change_percentage_24h_in_currency!=null);
 $('gainers').innerHTML=[...valid].sort((a,b)=>b.price_change_percentage_24h_in_currency-a.price_change_percentage_24h_in_currency).slice(0,5).map(moverItem).join('')||'<li>No data yet.</li>';
 $('losers').innerHTML=[...valid].sort((a,b)=>a.price_change_percentage_24h_in_currency-b.price_change_percentage_24h_in_currency).slice(0,5).map(moverItem).join('')||'<li>No data yet.</li>';
}
function render(){
 const q=$('search').value.toLowerCase().trim();
 let rows=coins.filter(c=>(!watchOnly||watchlist.has(c.id))&&(c.name.toLowerCase().includes(q)||c.symbol.toLowerCase().includes(q)));
 rows.sort((a,b)=>((a[sortKey]||0)-(b[sortKey]||0))*sortDir);
 $('rows').innerHTML=rows.map(c=>`<tr><td><button class="star ${watchlist.has(c.id)?'on':''}" type="button" data-watch="${esc(c.id)}" aria-label="Toggle ${esc(c.name)} watchlist">${watchlist.has(c.id)?'★':'☆'}</button></td><td>${c.market_cap_rank||'—'}</td><td><span class="coin">${c.image?`<img src="${esc(c.image)}" alt="${esc(c.name)} logo" loading="lazy">`:''}<span class="coin-name">${esc(c.name)}</span> <span class="symbol">${esc(c.symbol)}</span></span></td><td><strong>${priceFmt(c.current_price)}</strong></td><td>${pct(c.price_change_percentage_24h_in_currency)}</td><td>${pct(c.price_change_percentage_7d_in_currency)}</td><td>${compact(c.market_cap)}</td><td>${compact(c.total_volume)}</td><td><button class="chart-btn" type="button" data-chart="${esc(c.id)}">Chart</button></td></tr>`).join('')||`<tr><td colspan="9">${watchOnly?'Your watchlist is empty. Tap ☆ beside a coin to save it.':'No coins found.'}</td></tr>`;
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
 $('convertResult').textContent=`${money(usd,2)} · ${Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(usd)}`;
}
async function loadRates(){try{const r=await fetch('https://open.er-api.com/v6/latest/USD');if(!r.ok)throw new Error(r.status);const j=await r.json();if(j.result!=='success'||!j.rates)throw new Error('bad rates');CURRENCIES.forEach(c=>{if(Number(j.rates[c])>0)rates[c]=Number(j.rates[c])});ratesLive=true;}catch(e){ratesLive=false;}}
const RANGES={'1H':{days:1,ms:3600000,label:'1 hour'},'24H':{days:1,ms:86400000,label:'24 hours'},'7D':{days:7,ms:604800000,label:'7 days'},'30D':{days:30,ms:2592000000,label:'30 days'},'1Y':{days:365,ms:31536000000,label:'1 year'}};
const GECKO_BY_SYMBOL={btc:'bitcoin',eth:'ethereum',usdt:'tether',bnb:'binancecoin',xrp:'ripple',usdc:'usd-coin',sol:'solana',trx:'tron',doge:'dogecoin',ada:'cardano',bch:'bitcoin-cash',link:'chainlink',xlm:'stellar',avax:'avalanche-2',shib:'shiba-inu',ton:'the-open-network',sui:'sui',dot:'polkadot',ltc:'litecoin',near:'near',uni:'uniswap',icp:'internet-computer',pepe:'pepe',apt:'aptos',etc:'ethereum-classic',kas:'kaspa',fil:'filecoin',arb:'arbitrum',atom:'cosmos',inj:'injective-protocol',op:'optimism',imx:'immutable-x',rndr:'render-token',render:'render-token',hbar:'hedera-hashgraph',vet:'vechain',cro:'crypto-com-chain',xmr:'monero',algo:'algorand',ftm:'fantom',grt:'the-graph',sand:'the-sandbox',mana:'decentraland',aave:'aave',axs:'axie-infinity',theta:'theta-token',eos:'eos',xtz:'tezos',iota:'iota',neo:'neo',flow:'flow',egld:'elrond-erd-2',qnt:'quant-network',gala:'gala',ape:'apecoin',ldo:'lido-dao',crv:'curve-dao-token',mkr:'maker',snx:'havven',comp:'compound-governance-token',stx:'blockstack',sei:'sei-network',tia:'celestia',wld:'worldcoin-wld',pyth:'pyth-network',jup:'jupiter-exchange-solana',ondo:'ondo-finance',ena:'ethena',tao:'bittensor',wif:'dogwifcoin',bonk:'bonk',floki:'floki',fartcoin:'fartcoin',pengu:'pudgy-penguins',hype:'hyperliquid',dydx:'dydx-chain',s:'sonic-3',sonic:'sonic-3',mantle:'mantle',mnt:'mantle',okb:'okb',leo:'leo-token',dai:'dai',wbtc:'wrapped-bitcoin',weeth:'wrapped-eeth',steth:'staked-ether',weth:'weth',busd:'binance-usd',fdusd:'first-digital-usd',usde:'ethena-usde',xaut:'tether-gold',paxg:'pax-gold',bgb:'bitget-token',gt:'gatechain-token',kcs:'kucoin-shares',ht:'huobi-token',xdc:'xdce-crowd-sale',zeta:'zetachain',strk:'starknet',zk:'zksync',not:'notcoin',dogs:'dogs-2',hmstr:'hamster-kombat',cat:'simon-s-cat',popcat:'popcat',brett:'based-brett',mog:'mog-coin',turbo:'turbo',neiro:'neiro-3',goat:'goatseus-maximus',act:'act-i-the-ai-prophecy',ai16z:'ai16z',virtual:'virtual-protocol',ai:'sleepless-ai',fet:'fetch-ai',agix:'singularitynet',ocean:'ocean-protocol',rpl:'rocket-pool',ens:'ethereum-name-service',pyusd:'paypal-usd',rlusd:'ripple-usd',usds:'usds',sky:'sky',morpho:'morpho',spx:'spx6900',fart:'fartcoin'};
let chartCoin=null,chartRange='24H',chartPoints=[],chartSeq=0,chartGeom=null,chartHover=-1;
function geckoId(c){
 if(GECKO_BY_SYMBOL[c.symbol])return GECKO_BY_SYMBOL[c.symbol];
 if(c.id&&!c.id.startsWith(c.symbol+'-'))return c.id;
 return c.name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function axisTime(ts){
 const d=new Date(ts);
 if(chartRange==='1H'||chartRange==='24H')return d.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
 if(chartRange==='1Y')return d.toLocaleDateString([],{month:'short',year:'numeric'});
 return d.toLocaleDateString([],{month:'short',day:'numeric'});
}
function fullTime(ts){return new Date(ts).toLocaleString([],{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});}
function statBox(label,value){return `<div class="coin-stat"><span>${label}</span><strong>${value}</strong></div>`;}
function renderModalStats(){
 const c=chartCoin;if(!c)return;
 const vals=chartPoints.map(p=>p[1]);
 const change=vals.length>1?(vals.at(-1)/vals[0]-1)*100:null;
 $('modalTitle').textContent=`${c.name} (${c.symbol.toUpperCase()})`;
 $('modalSub').textContent=`Rank #${c.market_cap_rank||'—'} · Prices in ${currency}`;
 $('modalPrice').innerHTML=`${priceFmt(c.current_price)} <small>${chartRange} ${pct(change)}</small>`;
 $('modalBody').innerHTML=
  statBox(chartRange+' change',pct(change))+
  statBox(chartRange+' high',vals.length?priceFmt(Math.max(...vals)):'—')+
  statBox(chartRange+' low',vals.length?priceFmt(Math.min(...vals)):'—')+
  statBox('Rank','#'+(c.market_cap_rank||'—'))+
  statBox('Market cap',compact(c.market_cap))+
  statBox('Volume 24h',compact(c.total_volume))+
  statBox('Change 24h',pct(c.price_change_percentage_24h_in_currency))+
  statBox('Change 7d',pct(c.price_change_percentage_7d_in_currency));
 document.querySelectorAll('[data-range]').forEach(b=>b.classList.toggle('active',b.dataset.range===chartRange));
}
async function loadChart(){
 const c=chartCoin;if(!c)return;
 const seq=++chartSeq,range=RANGES[chartRange];
 chartPoints=[];chartHover=-1;$('chartTooltip').hidden=true;
 renderModalStats();drawChart();
 $('chartStatus').textContent=`Loading ${chartRange} chart…`;
 try{
  const id=geckoId(c);
  const url=`https://api.coingecko.com/api/v3/coins/${encodeURIComponent(id)}/market_chart?vs_currency=usd&days=${range.days}`;
  let r=await fetch(url).catch(()=>null);
  if((!r||!r.ok)&&chartRange==='1Y'){await new Promise(x=>setTimeout(x,1500));r=await fetch(url.replace('days=365','days=364')).catch(()=>r)}
  if(!r.ok)throw new Error(r.status===429?'CoinGecko rate limit reached. Try again in a minute.':r?`CoinGecko chart unavailable (HTTP ${r.status}).`:'Network request failed. Try again.');
  const j=await r.json();
  let pts=(j.prices||[]).filter(p=>Array.isArray(p)&&isFinite(p[0])&&isFinite(p[1]));
  if(pts.length<2)throw new Error('CoinGecko returned no chart points for this coin.');
  const cutoff=pts.at(-1)[0]-range.ms;
  pts=pts.filter(p=>p[0]>=cutoff);
  if(c.current_price!=null&&Date.now()-pts.at(-1)[0]>60000)pts.push([Date.now(),c.current_price]);
  if(seq!==chartSeq)return;
  chartPoints=pts;
  $('chartStatus').textContent=`Source: CoinGecko · ${pts.length} points · ${fullTime(pts[0][0])} → ${fullTime(pts.at(-1)[0])}. Hover or touch the chart for exact values.`;
 }catch(e){
  if(seq!==chartSeq)return;
  const spark=c.sparkline_in_7d?.price||[];
  if(chartRange==='7D'&&spark.length>1){
   const now=Date.now(),step=range.ms/(spark.length-1);
   chartPoints=spark.map((v,i)=>[now-range.ms+i*step,v]);
   $('chartStatus').textContent='CoinGecko chart unavailable ('+e.message+') Showing the 7-day sparkline from the price table instead.';
  }else{
   chartPoints=[];
   $('chartStatus').textContent='Chart unavailable: '+e.message;
  }
 }
 renderModalStats();drawChart();
}
function showCoin(id){
 const c=coins.find(x=>x.id===id);if(!c)return;
 chartCoin=c;chartRange='24H';
 $('modal').classList.add('open');
 loadChart();
}
function drawChart(){
 const cv=$('spark');if(!cv)return;
 const ctx=cv.getContext('2d'),dpr=window.devicePixelRatio||1;
 const w=cv.clientWidth||600,h=cv.clientHeight||300;
 cv.width=w*dpr;cv.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
 const dark=document.documentElement.dataset.theme==='dark';
 ctx.font='11px system-ui,sans-serif';
 if(chartPoints.length<2){
  ctx.fillStyle=dark?'#a9bccd':'#5b6b7f';ctx.textAlign='center';
  ctx.fillText('No chart data',w/2,h/2);chartGeom=null;return;
 }
 const padL=8,padR=8,padT=22,padB=28,iw=w-padL-padR,ih=h-padT-padB;
 const vals=chartPoints.map(p=>p[1]);let min=Math.min(...vals),max=Math.max(...vals);
 if(min===max){min*=.999;max*=1.001;}
 const t0=chartPoints[0][0],t1=chartPoints.at(-1)[0]||t0+1;
 const X=ts=>padL+(ts-t0)/((t1-t0)||1)*iw, Y=v=>padT+(max-v)/(max-min)*ih;
 chartGeom={padL,padR,padT,padB,iw,ih,min,max,t0,t1,w,h};
 const up=vals.at(-1)>=vals[0],line=up?'#059669':'#dc2626';
 ctx.strokeStyle=dark?'rgba(169,188,205,.22)':'rgba(91,107,127,.22)';ctx.lineWidth=1;
 ctx.fillStyle=dark?'#a9bccd':'#5b6b7f';
 for(let i=0;i<=3;i++){
  const v=min+(max-min)*i/3,y=Y(v);
  ctx.beginPath();ctx.moveTo(padL,y);ctx.lineTo(w-padR,y);ctx.stroke();
  ctx.textAlign='left';ctx.fillText(priceFmt(v),padL+2,y-4);
 }
 ctx.textAlign='left';ctx.fillText(axisTime(t0),padL,h-8);
 ctx.textAlign='center';ctx.fillText(axisTime((t0+t1)/2),w/2,h-8);
 ctx.textAlign='right';ctx.fillText(axisTime(t1),w-padR,h-8);
 const grad=ctx.createLinearGradient(0,padT,0,h-padB);
 grad.addColorStop(0,up?'rgba(5,150,105,.32)':'rgba(220,38,38,.32)');
 grad.addColorStop(1,'rgba(0,0,0,0)');
 ctx.beginPath();
 chartPoints.forEach((p,i)=>{const x=X(p[0]),y=Y(p[1]);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});
 ctx.strokeStyle=line;ctx.lineWidth=2.4;ctx.lineJoin='round';ctx.stroke();
 ctx.lineTo(X(t1),h-padB);ctx.lineTo(X(t0),h-padB);ctx.closePath();ctx.fillStyle=grad;ctx.fill();
 if(chartHover>=0&&chartPoints[chartHover]){
  const p=chartPoints[chartHover],x=X(p[0]),y=Y(p[1]);
  ctx.strokeStyle=dark?'rgba(234,242,251,.55)':'rgba(15,31,51,.45)';ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(x,padT);ctx.lineTo(x,h-padB);ctx.stroke();
  ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fillStyle=line;ctx.fill();
  ctx.lineWidth=2;ctx.strokeStyle=dark?'#101d30':'#fff';ctx.stroke();
 }
}
function chartPointer(e){
 if(!chartGeom||chartPoints.length<2)return;
 const cv=$('spark'),rect=cv.getBoundingClientRect();
 const x=(e.touches?e.touches[0].clientX:e.clientX)-rect.left;
 const ts=chartGeom.t0+(x-chartGeom.padL)/chartGeom.iw*(chartGeom.t1-chartGeom.t0);
 let best=0,bd=Infinity;
 chartPoints.forEach((p,i)=>{const d=Math.abs(p[0]-ts);if(d<bd){bd=d;best=i;}});
 chartHover=best;drawChart();
 const p=chartPoints[best],tip=$('chartTooltip');
 tip.innerHTML=`${esc(priceFmt(p[1]))}<br>${esc(fullTime(p[0]))}`;
 tip.hidden=false;
 const px=chartGeom.padL+(p[0]-chartGeom.t0)/((chartGeom.t1-chartGeom.t0)||1)*chartGeom.iw;
 const py=chartGeom.padT+(chartGeom.max-p[1])/(chartGeom.max-chartGeom.min)*chartGeom.ih;
 tip.style.left=Math.min(Math.max(px+8,70),rect.width-70)+'px';
 tip.style.top=(py+8)+'px';
}
document.querySelectorAll('[data-range]').forEach(b=>b.onclick=()=>{chartRange=b.dataset.range;loadChart();});
$('spark').addEventListener('pointermove',chartPointer);
$('spark').addEventListener('pointerdown',chartPointer);
$('spark').addEventListener('touchmove',chartPointer,{passive:true});
$('spark').addEventListener('pointerleave',()=>{chartHover=-1;$('chartTooltip').hidden=true;drawChart();});
window.addEventListener('resize',()=>{if($('modal').classList.contains('open'))drawChart();});

document.querySelectorAll('th[data-sort]').forEach(th=>th.onclick=()=>{const k=th.dataset.sort;sortDir=sortKey===k?-sortDir:(k==='market_cap_rank'?1:-1);sortKey=k;render()});
$('search').oninput=render;$('refresh').onclick=load;$('amount').oninput=convert;$('coinSelect').onchange=convert;
$('fxRate').oninput=e=>{const v=parseFloat(e.target.value);if(v>0){rates[currency]=v;convert();renderAll();}};
$('currencySelect').onchange=e=>{currency=e.target.value;localStorage.setItem('coinpulsehub-currency',currency);renderAll();convert();if(chartCoin&&$('modal').classList.contains('open')){renderModalStats();drawChart();}};
$('watchOnly').onclick=()=>{watchOnly=!watchOnly;$('watchOnly').setAttribute('aria-pressed',watchOnly);render();};
$('closeModal').onclick=()=>$('modal').classList.remove('open');
$('modal').onclick=e=>{if(e.target.id==='modal')e.target.classList.remove('open')};
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('modal').classList.remove('open')});
const savedTheme=localStorage.getItem('coinpulsehub-theme')||localStorage.getItem('coinscope-theme');
if(savedTheme)document.documentElement.dataset.theme=savedTheme;
else if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.dataset.theme='dark';
$('theme').onclick=()=>{const n=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=n;localStorage.setItem('coinpulsehub-theme',n);if($('modal').classList.contains('open'))drawChart()};
loadRates().then(load);setInterval(load,60000);
