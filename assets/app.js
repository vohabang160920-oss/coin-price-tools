const API='https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&order=market_cap_desc&per_page=100&page=1&sparkline=true&price_change_percentage=24h,7d';
let coins=[],sortKey='market_cap',sortDir=-1,vndRate=25000;
const $=id=>document.getElementById(id);
const fmt=(n,d=2)=>n==null?'—':'$'+Number(n).toLocaleString('en-US',{maximumFractionDigits:d,minimumFractionDigits:d});
const compact=n=>n==null?'—':'$'+Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(n);
const pct=n=>n==null?'—':`<span class="${n>=0?'pos':'neg'}">${n>=0?'▲':'▼'} ${Math.abs(n).toFixed(2)}%</span>`;
const demo=[['bitcoin','Bitcoin','btc',97000,2.1,5.4,1900000000000,45000000000],['ethereum','Ethereum','eth',3400,1.4,3.2,410000000000,18000000000],['solana','Solana','sol',210,-1.2,8.1,100000000000,3500000000]].map((a,i)=>({id:a[0],name:a[1],symbol:a[2],image:'',current_price:a[3],price_change_percentage_24h_in_currency:a[4],price_change_percentage_7d_in_currency:a[5],market_cap:a[6],total_volume:a[7],market_cap_rank:i+1,sparkline_in_7d:{price:[a[3]*.95,a[3]*.98,a[3]*.97,a[3]]}}));
async function load(){
 $('status').textContent='Loading live prices…';
 try{
  const r=await fetch(API); if(!r.ok) throw new Error(r.status===429?'CoinGecko rate limit reached. Please wait a minute.':'Price API unavailable.');
  coins=await r.json(); $('status').textContent='Live data from CoinGecko · Updated '+new Date().toLocaleTimeString();
 }catch(e){coins=demo;$('status').textContent=e.message+' Showing clearly labeled demo fallback data.';}
 fillConverter(); render();
}
function render(){
 const q=$('search').value.toLowerCase();
 let rows=coins.filter(c=>c.name.toLowerCase().includes(q)||c.symbol.toLowerCase().includes(q));
 rows.sort((a,b)=>((a[sortKey]||0)-(b[sortKey]||0))*sortDir);
 $('rows').innerHTML=rows.map(c=>`<tr data-id="${c.id}"><td>${c.market_cap_rank||'—'}</td><td><span class="coin">${c.image?`<img src="${c.image}" alt="${c.name} logo" loading="lazy">`:''}${c.name} <span class="symbol">${c.symbol}</span></span></td><td><strong>${fmt(c.current_price,c.current_price<1?6:2)}</strong></td><td>${pct(c.price_change_percentage_24h_in_currency)}</td><td>${pct(c.price_change_percentage_7d_in_currency)}</td><td>${compact(c.market_cap)}</td><td>${compact(c.total_volume)}</td><td><button onclick="showCoin('${c.id}')">Chart</button></td></tr>`).join('')||'<tr><td colspan="8">No coins found.</td></tr>';
}
function fillConverter(){
 $('coinSelect').innerHTML=coins.map(c=>`<option value="${c.id}">${c.name} (${c.symbol.toUpperCase()})</option>`).join('');
 convert();
}
function convert(){
 const c=coins.find(x=>x.id===$('coinSelect').value); if(!c)return;
 const amount=parseFloat($('amount').value)||0, usd=amount*c.current_price;
 $('convertResult').textContent=`${fmt(usd)} · ${(usd*vndRate).toLocaleString('en-US',{maximumFractionDigits:0})} VND`;
}
async function loadVnd(){
 try{const r=await fetch('https://api.exchangerate.host/latest?base=USD&symbols=VND');const j=await r.json();if(j.rates?.VND)vndRate=j.rates.VND;}catch(e){}
 $('vndRate').value=Math.round(vndRate);
}
window.showCoin=id=>{
 const c=coins.find(x=>x.id===id); if(!c)return;
 $('modalTitle').textContent=`${c.name} (${c.symbol.toUpperCase()})`;
 $('modalBody').innerHTML=`<p><strong>${fmt(c.current_price,6)}</strong> · 24h ${pct(c.price_change_percentage_24h_in_currency)} · 7d ${pct(c.price_change_percentage_7d_in_currency)}</p><p>Market cap ${compact(c.market_cap)} · Volume ${compact(c.total_volume)}</p>`;
 $('modal').classList.add('open'); drawSpark(c.sparkline_in_7d?.price||[]);
};
function drawSpark(data){
 const cv=$('spark'),ctx=cv.getContext('2d');cv.width=cv.clientWidth*2;cv.height=440;ctx.clearRect(0,0,cv.width,cv.height);
 if(data.length<2)return;const min=Math.min(...data),max=Math.max(...data);
 ctx.beginPath();data.forEach((v,i)=>{const x=i/(data.length-1)*cv.width,y=cv.height-((v-min)/(max-min||1))*(cv.height-40)-20;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});
 ctx.strokeStyle=data.at(-1)>=data[0]?'#059669':'#dc2626';ctx.lineWidth=5;ctx.stroke();
}
document.querySelectorAll('th[data-sort]').forEach(th=>th.onclick=()=>{const k=th.dataset.sort;sortDir=sortKey===k?-sortDir:-1;sortKey=k;render()});
$('search').oninput=render;$('refresh').onclick=load;$('amount').oninput=convert;$('coinSelect').onchange=convert;
$('vndRate').oninput=e=>{vndRate=parseFloat(e.target.value)||25000;convert()};
$('closeModal').onclick=()=>$('modal').classList.remove('open');
$('modal').onclick=e=>{if(e.target.id==='modal')e.target.classList.remove('open')};
const saved=localStorage.getItem('coinscope-theme');if(saved)document.documentElement.dataset.theme=saved;
$('theme').onclick=()=>{const n=document.documentElement.dataset.theme==='dark'?'light':'dark';document.documentElement.dataset.theme=n;localStorage.setItem('coinscope-theme',n)};
loadVnd().then(load);setInterval(load,60000);
