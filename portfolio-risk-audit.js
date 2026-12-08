(function(){
function initPortfolioRiskSimulator(){
 if(document.getElementById("portfolioRiskAuditSimulator")) return;
 const section=document.createElement("section");
 section.id="portfolioRiskAuditSimulator";
 section.className="panel";
 section.style.cssText="margin:24px 0;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 section.innerHTML='<div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px"><div><h2 style="margin:0 0 6px">Combined Portfolio Risk Audit Simulator</h2><p class="muted" style="margin:0">Existing exposure + proposed trade risk · simulation only · no account impact</p></div><span id="praStatus" class="badge">READY TO CHECK</span></div><div class="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;margin-top:16px"><div class="card"><label>Current open risk ($)</label><input id="praCurrent" type="number" min="0" step="0.01" value="0" style="width:100%"><small>Auto-read from Paper Trading dashboard; editable</small></div><div class="card"><label>Proposed trade SL risk ($)</label><input id="praProposed" type="number" min="0" step="0.01" value="0" style="width:100%"><small>Estimated loss if stop-loss is hit</small></div><div class="card"><label>Portfolio risk budget (%)</label><input id="praBudgetPct" type="number" min="0.01" max="100" step="0.05" value="1" style="width:100%"><small>Defaults to current Paper Trading limit when available</small></div><div class="card"><label>Account balance ($)</label><input id="praBalance" type="number" min="0" step="0.01" value="10000" style="width:100%"><small>Read from virtual balance when available</small></div></div><div class="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-top:14px"><div class="card"><small>Combined risk</small><h3 id="praCombined">$0.00</h3></div><div class="card"><small>Risk budget</small><h3 id="praLimit">$0.00</h3></div><div class="card"><small>Budget utilization</small><h3 id="praUtil">0.0%</h3></div><div class="card"><small>Remaining budget</small><h3 id="praRemaining">$0.00</h3></div></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px"><button type="button" id="praCheck">Run Portfolio Risk Check</button><button type="button" id="praReset" class="secondary">Reset Proposed Risk</button></div><p id="praExplanation" class="muted" style="margin:12px 0 0">Enter the proposed trade stop-loss risk and run the check. This tool never places or changes an order.</p>';
 const anchor=document.querySelector("footer")||document.body.lastElementChild;
 document.body.insertBefore(section,anchor&&anchor!==document.body?anchor:null);
 const $=id=>document.getElementById(id);
 function num(v){const n=Number(v);return Number.isFinite(n)&&n>0?n:0}
 function readCard(label){const cards=[...document.querySelectorAll(".card")];const c=cards.find(x=>(x.innerText||"").includes(label));if(!c)return null;const m=(c.innerText||"").match(/\$\s*([\d,]+(?:\.\d+)?)/);return m?Number(m[1].replace(/,/g,"")):null}
 function sync(){
  const open=readCard("Combined Open Risk");if(open!==null&&$("praCurrent").dataset.edited!=="1")$("praCurrent").value=open.toFixed(2);
  const bal=readCard("Virtual Balance");if(bal!==null&&$("praBalance").dataset.edited!=="1")$("praBalance").value=bal.toFixed(2);
  const limitInput=document.getElementById("paperCombinedRisk");if(limitInput&&limitInput.value!==""&&$("praBudgetPct").dataset.edited!=="1")$("praBudgetPct").value=limitInput.value;
 }
 ["praCurrent","praProposed","praBudgetPct","praBalance"].forEach(id=>$(id).addEventListener("input",()=>$(id).dataset.edited="1"));
 function run(){
  sync();const current=num($("praCurrent").value),proposed=num($("praProposed").value),balance=num($("praBalance").value),pct=num($("praBudgetPct").value);
  const combined=current+proposed,limit=balance*pct/100,util=limit>0?combined/limit*100:Infinity,remaining=limit-combined,pass=limit>0&&remaining>=-0.000001;
  $("praCombined").textContent="$"+combined.toFixed(2);$("praLimit").textContent="$"+limit.toFixed(2);$("praUtil").textContent=Number.isFinite(util)?util.toFixed(1)+"%":"—";$("praRemaining").textContent="$"+remaining.toFixed(2);
  $("praStatus").textContent=pass?"PASS — WITHIN BUDGET":"BLOCK — BUDGET EXCEEDED";
  $("praStatus").style.cssText="padding:7px 11px;border-radius:999px;font-weight:700;background:"+(pass?"#14532d":"#7f1d1d")+";color:#fff";
  $("praExplanation").textContent=pass?"Combined estimated stop-loss risk is within the selected portfolio budget. Remaining capacity: $"+Math.max(0,remaining).toFixed(2)+".":"Combined estimated stop-loss risk exceeds the selected budget by $"+Math.abs(remaining).toFixed(2)+". Reduce proposed risk or review existing exposure. No order was placed.";
 }
 $("praCheck").addEventListener("click",run);
 $("praReset").addEventListener("click",()=>{$("praProposed").value="0";$("praProposed").dataset.edited="1";run()});
 sync();run();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initPortfolioRiskSimulator);else initPortfolioRiskSimulator();
})();
(function(){
function initRiskStressAudit(){
 if(document.getElementById("riskStressAudit"))return;
 const anchor=document.getElementById("portfolioRiskAuditSimulator");if(!anchor)return;
 const panel=document.createElement("section");panel.id="riskStressAudit";panel.className="panel";
 panel.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 panel.innerHTML='<h2 style="margin:0 0 6px">Stop-Loss Gap & Execution Stress Test</h2><p class="muted" style="margin:0 0 14px">Stress-tests estimated risk if slippage, spread or stop execution increases losses. Hypothetical scenarios only — not a prediction or guaranteed maximum loss.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px"><div class="card"><small>Base combined risk</small><h3 id="rsaBase">$0.00</h3></div><div class="card"><small>1.25× stress</small><h3 id="rsa125">$0.00</h3></div><div class="card"><small>1.5× stress</small><h3 id="rsa150">$0.00</h3></div><div class="card"><small>2× stress</small><h3 id="rsa200">$0.00</h3></div></div><div class="card" style="margin-top:12px"><small>Budget remaining after 1.5× stress</small><h3 id="rsaHeadroom">$0.00</h3><p id="rsaVerdict" class="muted" style="margin:0">Run stress test after entering current and proposed risk above.</p></div><button type="button" id="rsaRun" style="margin-top:12px">Run Stress Test</button>';
 anchor.insertAdjacentElement("afterend",panel);
 function n(id){const el=document.getElementById(id),v=el?Number(el.value):0;return Number.isFinite(v)&&v>0?v:0}
 function money(v){return "$"+v.toFixed(2)}
 function run(){
  const base=n("praCurrent")+n("praProposed"),budget=n("praBalance")*n("praBudgetPct")/100;
  const a=base*1.25,b=base*1.5,c=base*2,head=budget-b;
  document.getElementById("rsaBase").textContent=money(base);
  document.getElementById("rsa125").textContent=money(a);
  document.getElementById("rsa150").textContent=money(b);
  document.getElementById("rsa200").textContent=money(c);
  document.getElementById("rsaHeadroom").textContent=money(head);
  document.getElementById("rsaVerdict").textContent=budget<=0?"Set a valid account balance and risk budget above.":head>=0?"PASS at 1.5× stress: estimated risk remains within budget by "+money(head)+".": "WARNING: 1.5× stress exceeds budget by "+money(Math.abs(head))+". Reduce exposure or increase risk headroom only if your risk policy allows.";
 }
 document.getElementById("rsaRun").addEventListener("click",run);
 ["praCurrent","praProposed","praBalance","praBudgetPct"].forEach(id=>{const el=document.getElementById(id);if(el)el.addEventListener("input",run)});
 run();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initRiskStressAudit);else initRiskStressAudit();
})();

(function(){
function initMultiMarketAllocator(){
 if(document.getElementById("multiMarketAllocator"))return;
 const anchor=document.getElementById("riskStressAudit");if(!anchor)return;
 const p=document.createElement("section");p.id="multiMarketAllocator";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 const names=["Gold / XAUUSD","Silver","Crude Oil","NIFTY 50","Bitcoin"];
 p.innerHTML='<h2 style="margin:0 0 6px">Multi-Market Exposure & Correlation Allocator</h2><p class="muted" style="margin:0 0 14px">Enter annualized volatility estimates from the same lookback period. Allocations are inverse-volatility estimates with a 35% per-market cap; correlation input adjusts estimated portfolio volatility. This does not connect to live prices or place orders.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px"><div class="card"><label>Portfolio risk budget ($)</label><input id="mmaBudget" type="number" min="1" step="1" value="100" style="width:100%"></div><div class="card"><label>Average pairwise correlation</label><input id="mmaCorr" type="number" min="-0.99" max="1" step="0.01" value="0.30" style="width:100%"><small>Use same-period return correlations</small></div><div class="card"><label>Max allocation per market (%)</label><input id="mmaCap" type="number" min="5" max="100" step="1" value="35" style="width:100%"></div></div><div style="overflow:auto;margin-top:14px"><table style="width:100%;border-collapse:collapse;min-width:520px"><thead><tr><th style="text-align:left;padding:8px">Market</th><th style="text-align:left;padding:8px">Annualized Volatility (%)</th><th style="text-align:left;padding:8px">Risk Allocation</th><th style="text-align:left;padding:8px">Budget Amount</th></tr></thead><tbody>'+names.map((name,i)=>'<tr><td style="padding:8px">'+name+'</td><td style="padding:8px"><input id="mmaVol'+i+'" type="number" min="0.1" max="500" step="0.1" value="'+[18,28,32,20,65][i]+'" style="width:110px"></td><td id="mmaWeight'+i+'" style="padding:8px">—</td><td id="mmaAmount'+i+'" style="padding:8px">—</td></tr>').join("")+'</tbody></table></div><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:14px"><div class="card"><small>Estimated portfolio volatility</small><h3 id="mmaPortVol">—</h3></div><div class="card"><small>Top market allocation</small><h3 id="mmaTop">—</h3></div><div class="card"><small>Markets included</small><h3>5</h3></div></div><button id="mmaRun" type="button" style="margin-top:12px">Calculate Risk Allocation</button><p id="mmaNote" class="muted" style="margin:10px 0 0">Illustrative default volatility values — replace with measured values before relying on this estimate.</p><button id="mmaCsv" type="button" class="secondary" style="margin-top:10px">Export Allocation CSV</button>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id),money=v=>"$"+v.toFixed(2);
 let last=[];
 function calc(){
  const vols=names.map((_,i)=>Number($("mmaVol"+i).value)),budget=Number($("mmaBudget").value),corr=Number($("mmaCorr").value),cap=Number($("mmaCap").value)/100;
  if(vols.some(v=>!Number.isFinite(v)||v<=0)||!Number.isFinite(budget)||budget<=0||!Number.isFinite(corr)||corr<-.99||corr>1||!Number.isFinite(cap)||cap<=0||cap>1){$("mmaNote").textContent="Invalid input: volatility and budget must be positive; correlation -0.99 to 1; cap greater than 0 and at most 100%.";return}
  if(cap*names.length<.9999){$("mmaNote").textContent="A 35% cap across five markets cannot allocate the full budget. Increase cap to at least 20%.";if(cap*names.length<.9999)return}
  let w=vols.map(v=>1/v),fixed=Array(5).fill(false),weights=Array(5).fill(0);
  for(let step=0;step<6;step++){
   const free=w.reduce((a,v,i)=>a+(!fixed[i]?v:0),0),remaining=1-weights.reduce((a,v)=>a+v,0);
   if(free<=0)break;
   let changed=false;
   w.forEach((v,i)=>{if(!fixed[i]&&remaining*v/free>cap){weights[i]=cap;fixed[i]=true;changed=true}});
   if(!changed){w.forEach((v,i)=>{if(!fixed[i])weights[i]=remaining*v/free});break}
  }
  const variance=vols.reduce((sum,vi,i)=>sum+weights[i]*weights[i]*vi*vi,0)+2*vols.reduce((sum,vi,i)=>sum+vols.slice(i+1).reduce((z,vj,j)=>z+weights[i]*weights[i+j+1]*vi*vj*corr,0),0);
  const portVol=Math.sqrt(Math.max(0,variance)),maxI=weights.indexOf(Math.max(...weights));
  last=names.map((name,i)=>({market:name,volatility:vols[i],weight:weights[i],allocation:weights[i]*budget}));
  last.forEach((r,i)=>{$("mmaWeight"+i).textContent=(r.weight*100).toFixed(1)+"%";$("mmaAmount"+i).textContent=money(r.allocation)});
  $("mmaPortVol").textContent=portVol.toFixed(2)+"%";$("mmaTop").textContent=names[maxI]+" · "+(weights[maxI]*100).toFixed(1)+"%";
  $("mmaNote").textContent="Calculated from entered volatility and one average-correlation assumption. Not a full pairwise covariance matrix; estimates are only as reliable as the inputs. Allocation sums to "+(weights.reduce((a,v)=>a+v,0)*100).toFixed(1)+"%.";
 }
 $("mmaRun").addEventListener("click",calc);
 ["mmaBudget","mmaCorr","mmaCap",...names.map((_,i)=>"mmaVol"+i)].forEach(id=>$(id).addEventListener("input",calc));
 $("mmaCsv").addEventListener("click",()=>{if(!last.length)calc();if(!last.length)return;const rows=[["Market","Annualized Volatility %","Allocation %","Budget Amount"],...last.map(r=>[r.market,r.volatility,(r.weight*100).toFixed(2),r.allocation.toFixed(2)])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\\r\\n");const url=URL.createObjectURL(new Blob(["\\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="multi-market-risk-allocation.csv";a.click();URL.revokeObjectURL(url)});
 calc();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",initMultiMarketAllocator);else initMultiMarketAllocator();
})();

(function(){
function attachLiveMarketRiskInputs(){
 const runBtn=document.getElementById("mmaRun"),section=document.getElementById("multiMarketAllocator");
 if(!runBtn||!section||document.getElementById("mmaLoadActual"))return;
 const b=document.createElement("button");b.id="mmaLoadActual";b.type="button";b.textContent="Load Actual Bundled Market Data";b.style.cssText="margin:10px 8px 0 0";runBtn.parentNode.insertBefore(b,runBtn);
 const keys=[["gold_futures","Gold / XAUUSD"],["silver","Silver"],["crude_oil","Crude Oil"],["nifty50","NIFTY 50"],["bitcoin","Bitcoin"]];
 b.addEventListener("click",()=>{
  try{
   if(typeof dashboardMarketData==="undefined"||!dashboardMarketData)throw new Error("Bundled market data abhi load nahi hua. Data refresh/load karke dobara try karein.");
   const series={};
   keys.forEach(([key,label])=>{const raw=dashboardMarketData[key]?.candles;if(!Array.isArray(raw))return;const d=raw.map(x=>({date:String(x.date||""),close:Number(x.close)})).filter(x=>x.date&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));const r={};for(let i=1;i<d.length;i++)r[d[i].date]=d[i].close/d[i-1].close;if(Object.keys(r).length>=100)series[label]=r});
   const names=Object.keys(series);if(names.length<2)throw new Error("Kam se kam 2 markets ka 100+ daily return data zaroori hai.");
   const sets=names.map(n=>new Set(Object.keys(series[n]))),common=[...sets[0]].filter(d=>sets.every(x=>x.has(d))).sort();if(common.length<100)throw new Error("Markets ke beech common daily history 100 sessions se kam hai.");
   const vals=names.map(n=>common.map(d=>series[n][d])),mean=a=>a.reduce((x,y)=>x+y,0)/a.length;
   const std=a=>{const m=mean(a);return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/(a.length-1))*Math.sqrt(252)*100};
   const corr=(a,c)=>{const ma=mean(a),mc=mean(c),den=Math.sqrt(a.reduce((z,x)=>z+(x-ma)**2,0)*c.reduce((z,x)=>z+(x-mc)**2,0));return den?a.reduce((z,x,i)=>z+(x-ma)*(c[i]-mc),0)/den:0};
   keys.forEach((x,i)=>{const el=document.getElementById("mmaVol"+i);if(el)el.value="0"});
   names.forEach((n,i)=>{const idx=keys.findIndex(x=>x[1]===n),el=document.getElementById("mmaVol"+idx);if(el)el.value=std(vals[i]).toFixed(2)});
   const cs=[];for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++)cs.push(corr(vals[i],vals[j]));
   document.getElementById("mmaCorr").value=mean(cs).toFixed(3);runBtn.click();
   document.getElementById("mmaNote").textContent="Loaded "+names.length+" markets · "+common.length+" aligned daily return sessions · volatility and average pairwise correlation calculated from bundled historical data. Missing markets are excluded; allocation is valid only for loaded markets. Equal-correlation approximation, not full covariance optimization.";
  }catch(e){const note=document.getElementById("mmaNote");if(note)note.textContent=e.message||String(e)}
 });
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(attachLiveMarketRiskInputs,500));else setTimeout(attachLiveMarketRiskInputs,500);
})();

(function(){
function initWalkForwardPortfolioLab(){
 if(document.getElementById("walkForwardPortfolioLab"))return;
 const anchor=document.getElementById("multiMarketAllocator");if(!anchor)return;
 const p=document.createElement("section");p.id="walkForwardPortfolioLab";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Walk-Forward Multi-Market Portfolio Backtest</h2><p class="muted" style="margin:0 0 14px">No-lookahead rolling allocation: weights use only the previous 90 common daily returns and rebalance every 21 sessions. Includes turnover costs. Historical research only.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px"><div class="card"><label>Lookback sessions</label><input id="wfLookback" type="number" min="30" max="500" value="90" style="width:100%"></div><div class="card"><label>Rebalance frequency</label><input id="wfRebalance" type="number" min="5" max="126" value="21" style="width:100%"></div><div class="card"><label>Cost per side (%)</label><input id="wfCost" type="number" min="0" max="2" step="0.01" value="0.05" style="width:100%"></div><div class="card"><label>Per-market weight cap (%)</label><input id="wfCap" type="number" min="20" max="100" value="35" style="width:100%"></div></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button id="wfRun" type="button">Run Walk-Forward Portfolio Test</button><button id="wfExport" type="button" class="secondary">Export Daily Equity CSV</button></div><div id="wfResults" style="margin-top:14px"></div><p id="wfNote" class="muted" style="margin:10px 0 0">Requires at least two markets with 100+ aligned daily returns. Starting capital $10,000. Equal-weight benchmark uses the same common dates and costs.</p>';
 anchor.insertAdjacentElement("afterend",p);
 let latest=null;
 const $=id=>document.getElementById(id),fmt=v=>Number.isFinite(v)?v.toFixed(2):"—";
 function load(){
  const defs=[["gold_futures","Gold Futures"],["silver","Silver"],["crude_oil","Crude Oil"],["nifty50","NIFTY 50"],["bitcoin","Bitcoin"]],maps={};
  if(typeof dashboardMarketData==="undefined"||!dashboardMarketData)throw new Error("Bundled historical market data is not loaded.");
  defs.forEach(([key,name])=>{const raw=dashboardMarketData[key]?.candles;if(!Array.isArray(raw))return;const d=raw.map(x=>({date:String(x.date||""),close:Number(x.close)})).filter(x=>x.date&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));const m={};for(let i=1;i<d.length;i++)m[d[i].date]=d[i].close/d[i-1].close-1;if(Object.keys(m).length>=100)maps[name]=m});
  const names=Object.keys(maps);if(names.length<2)throw new Error("At least two markets with 100+ returns are required.");
  const sets=names.map(n=>new Set(Object.keys(maps[n]))),dates=[...sets[0]].filter(d=>sets.every(s=>s.has(d))).sort();
  if(dates.length<150)throw new Error("At least 150 common daily sessions are required for a 90-session warm-up and test.");
  return {names,dates,returns:dates.map(d=>names.map(n=>maps[n][d]))};
 }
 function allocate(hist,cap){
  const n=hist[0].length,vol=[];
  for(let j=0;j<n;j++){const a=hist.map(r=>r[j]),m=a.reduce((x,y)=>x+y,0)/a.length,v=a.reduce((x,y)=>x+(y-m)**2,0)/Math.max(1,a.length-1);vol.push(Math.sqrt(v))}
  const inv=vol.map(v=>v>1e-12?1/v:0),w=Array(n).fill(0);let active=inv.map((v,i)=>i).filter(i=>inv[i]>0),remain=1;
  for(let k=0;k<n+1&&active.length;k++){const total=active.reduce((a,i)=>a+inv[i],0);if(!total)break;const capped=active.filter(i=>remain*inv[i]/total>cap);if(!capped.length){active.forEach(i=>w[i]=remain*inv[i]/total);remain=0;break;}capped.forEach(i=>{w[i]=cap;remain-=cap});active=active.filter(i=>!capped.includes(i))}
  return w;
 }
 function stats(path){const rs=path.map(x=>x.r),n=rs.length;if(!n)return null;let eq=10000,peak=eq,dd=0;const curve=[];rs.forEach((r,i)=>{eq*=1+r;peak=Math.max(peak,eq);dd=Math.min(dd,(eq/peak-1)*100);curve.push({date:path[i].date,equity:eq,return:r*100})});const mean=rs.reduce((a,b)=>a+b,0)/n,variance=rs.reduce((a,b)=>a+(b-mean)**2,0)/Math.max(1,n-1),sorted=[...rs].sort((a,b)=>a-b),tail=Math.max(1,Math.ceil(n*.05));return {ret:(eq/10000-1)*100,annVol:Math.sqrt(variance*252)*100,dd,sharpe:variance>0?mean/Math.sqrt(variance)*Math.sqrt(252):0,var95:-sorted[Math.floor(n*.05)]*100,es95:-sorted.slice(0,tail).reduce((a,b)=>a+b,0)/tail*100,equity:eq,curve}}
 function run(){
  try{
   const {names,dates,returns}=load(),look=Math.max(30,Math.min(500,Math.floor(Number($("wfLookback").value)||90))),freq=Math.max(5,Math.min(126,Math.floor(Number($("wfRebalance").value)||21))),cost=Math.max(0,Number($("wfCost").value)||0)/100,cap=Math.max(.2,Math.min(1,(Number($("wfCap").value)||35)/100));
   if(cap*names.length<.9999)throw new Error("Weight cap too low to allocate 100% across available markets.");
   const wf=[],bench=[];let weights=Array(names.length).fill(1/names.length),prev=weights.slice(),lastRebalance=-freq,turnoverTotal=0;
   for(let t=look;t<dates.length;t++){
    let turnover=0;
    if(t-lastRebalance>=freq){weights=allocate(returns.slice(t-look,t),cap);turnover=weights.reduce((a,w,i)=>a+Math.abs(w-prev[i]),0);turnoverTotal+=turnover;prev=weights.slice();lastRebalance=t;}
    const gross=weights.reduce((a,w,i)=>a+w*returns[t][i],0);
    wf.push({date:dates[t],r:gross-turnover*cost});
    const equal=returns[t].reduce((a,r)=>a+r,0)/names.length;
    bench.push({date:dates[t],r:equal});
   }
   const a=stats(wf),b=stats(bench);if(!a||!b)throw new Error("No out-of-sample returns generated.");
   latest={names,from:dates[look],to:dates[dates.length-1],lookback:look,frequency:freq,costPct:cost*100,capPct:cap*100,turnover:turnoverTotal,weighted:a,benchmark:b};
   const cards=(label,x)=>'<div class="card"><b>'+label+'</b><div class="grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:8px">'+[['Net return',fmt(x.ret)+'%'],['Annualized volatility',fmt(x.annVol)+'%'],['Max drawdown',fmt(x.dd)+'%'],['Sharpe (0% rf)',fmt(x.sharpe)],['VaR 95% / day',fmt(x.var95)+'%'],['ES 95% / day',fmt(x.es95)+'%'],['Final equity','$'+fmt(x.equity)],['Test sessions',x.curve.length]].map(([k,v])=>'<div class="metric-card"><small>'+k+'</small><h3>'+v+'</h3></div>').join("")+'</div></div>';
   $("wfResults").innerHTML='<p class="muted">Out-of-sample window: '+latest.from+' → '+latest.to+' · Markets: '+names.join(", ")+' · '+look+'-session trailing volatility · '+freq+'-session rebalance · '+fmt(cost*100)+'% cost per 1.0 turnover.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:12px">'+cards("Inverse-Volatility Walk-Forward",a)+cards("Equal-Weight Benchmark",b)+'</div><div class="card" style="margin-top:12px"><small>Total allocation turnover (one-way absolute weight changes)</small><h3>'+fmt(turnoverTotal)+'</h3><p class="muted">No future data used for weights: each rebalance uses only the preceding lookback window. Costs are approximated as turnover × cost per side; taxes, financing, market impact and asset-specific trading calendars are not included.</p></div>';
   $("wfNote").textContent="Research only. Historical results are not forecasts. Static generic daily returns; no broker contract sizing.";
  }catch(e){$("wfResults").textContent=e.message||String(e)}
 }
 $("wfRun").addEventListener("click",run);
 $("wfExport").addEventListener("click",()=>{if(!latest)run();if(!latest)return;const rows=[["strategy","date","equity","daily_return_pct"],...latest.weighted.curve.map(x=>["inverse_vol_walk_forward",x.date,x.equity,x.return]),...latest.benchmark.curve.map(x=>["equal_weight_benchmark",x.date,x.equity,x.return])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="walk-forward-multi-market-equity.csv";a.click();URL.revokeObjectURL(url)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initWalkForwardPortfolioLab,600));else setTimeout(initWalkForwardPortfolioLab,600);
})();

(function(){
function initPortfolioRobustnessLab(){
 if(document.getElementById("portfolioRobustnessLab"))return;
 const anchor=document.getElementById("walkForwardPortfolioLab");if(!anchor)return;
 const p=document.createElement("section");p.id="portfolioRobustnessLab";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">3-Window Portfolio Robustness Audit</h2><p class="muted" style="margin:0 0 14px">Splits the post-warm-up history into three chronological out-of-sample windows. Each window starts with equal weights, then re-estimates inverse-volatility weights from trailing history only. No parameter search.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px"><div class="card"><label>Training lookback</label><input id="prLook" type="number" min="30" max="500" value="90" style="width:100%"></div><div class="card"><label>Rebalance sessions</label><input id="prFreq" type="number" min="5" max="126" value="21" style="width:100%"></div><div class="card"><label>Cost per side (%)</label><input id="prCost" type="number" min="0" max="2" step="0.01" value="0.05" style="width:100%"></div><div class="card"><label>Market weight cap (%)</label><input id="prCap" type="number" min="20" max="100" value="35" style="width:100%"></div></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><button id="prRun" type="button">Run 3-Window Robustness</button><button id="prExport" type="button" class="secondary">Export Window Results CSV</button></div><div id="prResults" style="margin-top:14px"></div><p id="prNote" class="muted" style="margin:10px 0 0">Requires at least 2 markets and 180 aligned daily returns. Uses bundled historical data only.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id),fmt=v=>Number.isFinite(v)?v.toFixed(2):"—";let last=null;
 function data(){
  const defs=[["gold_futures","Gold Futures"],["silver","Silver"],["crude_oil","Crude Oil"],["nifty50","NIFTY 50"],["bitcoin","Bitcoin"]],maps={};
  if(typeof dashboardMarketData==="undefined"||!dashboardMarketData)throw new Error("Bundled historical market data is not loaded.");
  defs.forEach(([key,name])=>{const raw=dashboardMarketData[key]?.candles;if(!Array.isArray(raw))return;const d=raw.map(x=>({date:String(x.date||""),close:Number(x.close)})).filter(x=>x.date&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));const m={};for(let i=1;i<d.length;i++)m[d[i].date]=d[i].close/d[i-1].close-1;if(Object.keys(m).length>=100)maps[name]=m});
  const names=Object.keys(maps);if(names.length<2)throw new Error("At least two markets with 100+ daily returns are required.");
  const sets=names.map(n=>new Set(Object.keys(maps[n]))),dates=[...sets[0]].filter(d=>sets.every(s=>s.has(d))).sort();if(dates.length<180)throw new Error("At least 180 aligned daily returns are required.");
  return {names,dates,returns:dates.map(d=>names.map(n=>maps[n][d]))};
 }
 function alloc(hist,cap){const n=hist[0].length,v=Array(n).fill(0);for(let j=0;j<n;j++){const a=hist.map(r=>r[j]),m=a.reduce((x,y)=>x+y,0)/a.length;v[j]=Math.sqrt(a.reduce((z,x)=>z+(x-m)**2,0)/Math.max(1,a.length-1))}const inv=v.map(x=>x>1e-12?1/x:0),w=Array(n).fill(0);let free=inv.map((x,i)=>i).filter(i=>inv[i]>0),left=1;for(let k=0;k<n+1&&free.length;k++){const total=free.reduce((z,i)=>z+inv[i],0);if(!total)break;const capped=free.filter(i=>left*inv[i]/total>cap);if(!capped.length){free.forEach(i=>w[i]=left*inv[i]/total);break}capped.forEach(i=>{w[i]=cap;left-=cap});free=free.filter(i=>!capped.includes(i))}return w}
 function summarize(rows){if(!rows.length)return null;let eq=10000,peak=eq,dd=0;const rs=rows.map(x=>x.r);rows.forEach(x=>{eq*=1+x.r;peak=Math.max(peak,eq);dd=Math.min(dd,(eq/peak-1)*100)});const m=rs.reduce((a,b)=>a+b,0)/rs.length,v=rs.reduce((a,b)=>a+(b-m)**2,0)/Math.max(1,rs.length-1),sorted=[...rs].sort((a,b)=>a-b),tail=Math.max(1,Math.ceil(rs.length*.05));return {from:rows[0].date,to:rows[rows.length-1].date,ret:(eq/10000-1)*100,dd,sharpe:v>0?m/Math.sqrt(v)*Math.sqrt(252):0,vol:Math.sqrt(v*252)*100,eq,n:rows.length,var95:-sorted[Math.floor(rs.length*.05)]*100,es95:-sorted.slice(0,tail).reduce((a,b)=>a+b,0)/tail*100}}
 function run(){
  try{
   const d=data(),look=Math.max(30,Math.min(500,Math.floor(Number($("prLook").value)||90))),freq=Math.max(5,Math.min(126,Math.floor(Number($("prFreq").value)||21))),cost=Math.max(0,Number($("prCost").value)||0)/100,cap=Math.max(.2,Math.min(1,(Number($("prCap").value)||35)/100));
   if(cap*d.names.length<.9999)throw new Error("Weight cap is too low to allocate the full portfolio.");
   const testStart=look,remaining=d.dates.length-testStart,foldSize=Math.floor(remaining/3);if(foldSize<30)throw new Error("Each test window must contain at least 30 sessions.");
   const folds=[],all=[];
   for(let k=0;k<3;k++){
    const start=testStart+k*foldSize,end=k===2?d.dates.length:start+foldSize,rows=[];let w=Array(d.names.length).fill(1/d.names.length),prev=w.slice(),last=-freq,turn=0;
    for(let t=start;t<end;t++){let tr=0;if(t-last>=freq){w=alloc(d.returns.slice(t-look,t),cap);tr=w.reduce((z,x,i)=>z+Math.abs(x-prev[i]),0);prev=w.slice();last=t}const gross=w.reduce((z,x,i)=>z+x*d.returns[t][i],0);rows.push({date:d.dates[t],r:gross-tr*cost})}
    const stats=summarize(rows);folds.push({window:k+1,...stats});all.push(...rows);
   }
   const agg=summarize(all);last={markets:d.names,lookback:look,frequency:freq,cost:cost*100,cap:cap*100,folds,aggregate:agg};
   const rows=folds.map(x=>'<tr><td style="padding:8px">'+x.window+'</td><td style="padding:8px">'+x.from+' → '+x.to+'</td><td style="padding:8px">'+fmt(x.ret)+'%</td><td style="padding:8px">'+fmt(x.dd)+'%</td><td style="padding:8px">'+fmt(x.sharpe)+'</td><td style="padding:8px">'+x.n+'</td></tr>').join("");
   $("prResults").innerHTML='<p class="muted">Markets: '+d.names.join(", ")+' · Each fold uses '+look+' prior sessions for volatility estimates and '+freq+'-session rebalancing.</p><div style="overflow:auto"><table style="width:100%;border-collapse:collapse;min-width:620px"><thead><tr><th>Window</th><th>OOS dates</th><th>Net return</th><th>Max DD</th><th>Sharpe</th><th>Sessions</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="grid" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px;margin-top:12px">'+[['Combined OOS return',fmt(agg.ret)+'%'],['Combined max drawdown',fmt(agg.dd)+'%'],['Combined Sharpe',fmt(agg.sharpe)],['Annualized volatility',fmt(agg.vol)+'%'],['Daily VaR 95%',fmt(agg.var95)+'%'],['Daily ES 95%',fmt(agg.es95)+'%']].map(([a,b])=>'<div class="card"><small>'+a+'</small><h3>'+b+'</h3></div>').join("")+'</div>';
   $("prNote").textContent="Chronological windows; no future data in allocation estimates. Combined result compounds the three OOS windows sequentially. Cost approximation is turnover × cost per side; no taxes, funding, impact, or contract sizing. These windows overlap prior research periods and are not a fresh untouched holdout.";
  }catch(e){$("prResults").textContent=e.message||String(e)}
 }
 $("prRun").addEventListener("click",run);
 $("prExport").addEventListener("click",()=>{if(!last)run();if(!last)return;const rows=[["window","from","to","net_return_pct","max_drawdown_pct","sharpe","volatility_pct","VaR95_pct","ES95_pct","sessions"],...last.folds.map(x=>[x.window,x.from,x.to,x.ret,x.dd,x.sharpe,x.vol,x.var95,x.es95,x.n])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="portfolio-robustness-3-windows.csv";a.click();URL.revokeObjectURL(url)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initPortfolioRobustnessLab,700));else setTimeout(initPortfolioRobustnessLab,700);
})();

(function(){
function initPortfolioMonteCarlo(){
 if(document.getElementById("portfolioMonteCarloLab"))return;
 const anchor=document.getElementById("portfolioRiskRobustness")||document.getElementById("riskStressAudit")||document.getElementById("portfolioRiskAuditSimulator")||document.querySelector("footer")||document.body;
 const p=document.createElement("section");p.id="portfolioMonteCarloLab";p.className="panel";
 p.style.cssText="margin:22px 0;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Monte Carlo Portfolio Simulator · Block Bootstrap</h2><p class="muted">Resamples contiguous blocks of actual aligned daily multi-market returns to preserve short-term clustering. Historical simulation only; not a forecast or guarantee.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px"><label>Simulation paths<input id="pmcPaths" type="number" min="100" max="5000" step="100" value="1000" style="width:100%"></label><label>Days per path<input id="pmcDays" type="number" min="63" max="756" step="21" value="252" style="width:100%"></label><label>Block length<input id="pmcBlock" type="number" min="2" max="30" value="10" style="width:100%"></label></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button type="button" id="pmcRun">Run Monte Carlo</button><button type="button" id="pmcExport">Export Simulation CSV</button></div><div id="pmcResults" aria-live="polite" class="muted">Ready · requires at least two markets with 180+ aligned daily returns.</div><p class="muted" id="pmcNote">Equal-weight daily portfolio returns; no transaction costs, taxes, financing, market impact or broker contract sizing. Past return distribution may not represent future risk.</p>';
 if(anchor===document.body)document.body.appendChild(p);else anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let latest=null;
 function marketReturns(){
  if(typeof dashboardMarketData==="undefined"||!dashboardMarketData)throw Error("Historical market dataset is not loaded.");
  const defs=[["gold_futures","Gold"],["silver","Silver"],["crude_oil","Crude"],["nifty50","NIFTY 50"],["bitcoin","Bitcoin"]],maps={};
  defs.forEach(([key,name])=>{const a=dashboardMarketData[key]?.candles;if(!Array.isArray(a))return;const d=a.map(x=>({date:String(x.date||""),close:Number(x.close)})).filter(x=>x.date&&x.close>0&&Number.isFinite(x.close)).sort((x,y)=>x.date.localeCompare(y.date));const m={};for(let i=1;i<d.length;i++)m[d[i].date]=d[i].close/d[i-1].close-1;if(Object.keys(m).length>=100)maps[name]=m});
  const names=Object.keys(maps);if(names.length<2)throw Error("At least two markets with 100+ daily returns are required.");
  const sets=names.map(n=>new Set(Object.keys(maps[n]))),dates=[...sets[0]].filter(d=>sets.every(s=>s.has(d))).sort();
  if(dates.length<180)throw Error("Only "+dates.length+" aligned returns; 180 are required.");
  return {names,dates,r:dates.map(d=>names.reduce((z,n)=>z+maps[n][d],0)/names.length)};
 }
 function quant(a,q){return a[Math.min(a.length-1,Math.max(0,Math.floor(q*(a.length-1))))]}
 function run(){
  try{
   const d=marketReturns(),paths=Math.max(100,Math.min(5000,Math.floor(Number($("pmcPaths").value)||1000))),days=Math.max(63,Math.min(756,Math.floor(Number($("pmcDays").value)||252))),block=Math.max(2,Math.min(30,Math.floor(Number($("pmcBlock").value)||10))),r=d.r;
   let seed=20261208;const rand=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return (seed>>>0)/4294967296};
   const finals=[],drawdowns=[],recoveryDurations=[],pathRows=[];let losses=0,ruins=0,severe=0;
   for(let k=0;k<paths;k++){let eq=10000,peak=eq,dd=0,idx=0,underwater=0,maxUnderwater=0,ruined=false,severePath=false;while(idx<days){const start=Math.floor(rand()*r.length);for(let b=0;b<block&&idx<days;b++,idx++){const x=r[(start+b)%r.length];eq*=1+x;peak=Math.max(peak,eq);const curDD=(eq/peak-1)*100;dd=Math.min(dd,curDD);if(curDD<=-10)severePath=true;if(eq<=8000)ruined=true;if(eq<peak){underwater++;maxUnderwater=Math.max(maxUnderwater,underwater)}else underwater=0}}const ret=(eq/10000-1)*100;finals.push(ret);drawdowns.push(dd);recoveryDurations.push(maxUnderwater);if(ret<0)losses++;if(ruined)ruins++;if(severePath)severe++;pathRows.push([k+1,eq,ret,dd,maxUnderwater,ruined?1:0,severePath?1:0])}
   finals.sort((a,b)=>a-b);drawdowns.sort((a,b)=>a-b);recoveryDurations.sort((a,b)=>a-b);
   const median=quant(finals,.5),p5=quant(finals,.05),p95=quant(finals,.95),medianDD=quant(drawdowns,.5),tailDD=quant(drawdowns,.05),medianRecovery=quant(recoveryDurations,.5),tailRecovery=quant(recoveryDurations,.95);
   latest={markets:d.names,dates:[d.dates[0],d.dates[d.dates.length-1]],paths,days,block,median,p5,p95,lossProbability:losses/paths*100,ruinProbability:ruins/paths*100,severeDrawdownProbability:severe/paths*100,medianDD,tailDD,medianRecovery,tailRecovery,pathRows};
   $("pmcResults").innerHTML='<p><b>Data:</b> '+d.names.join(" · ")+'<br><b>Aligned history:</b> '+d.dates[0]+' → '+d.dates[d.dates.length-1]+' · '+r.length+' daily returns</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['Median return',median.toFixed(2)+'%'],['5th percentile return',p5.toFixed(2)+'%'],['95th percentile return',p95.toFixed(2)+'%'],['Paths ending negative',(losses/paths*100).toFixed(1)+'%'],['20% capital-loss probability',(ruins/paths*100).toFixed(1)+'%'],['10% drawdown probability',(severe/paths*100).toFixed(1)+'%'],['Median longest recovery',medianRecovery+' days'],['95th percentile recovery',tailRecovery+' days'],['Median max drawdown',medianDD.toFixed(2)+'%'],['Worst 5% max drawdown',tailDD.toFixed(2)+'%']].map(x=>'<div class="card"><small>'+x[0]+'</small><h3>'+x[1]+'</h3></div>').join("")+'</div><p class="muted">Starting equity $10,000 · '+paths+' deterministic paths · '+days+' sessions · '+block+'-day moving blocks. Risk of ruin = equity touches $8,000; severe drawdown = peak-to-trough loss of 10% or more.</p>';
   $("pmcNote").textContent="Recovery duration is the longest consecutive time below a prior equity high; unfinished underwater periods are counted through the end of the path. Ruin and drawdown probabilities are scenario frequencies, not forecasts or guarantees. Equal-weight portfolio; costs excluded.";
  }catch(e){$("pmcResults").textContent=e.message||String(e)}
 }
 $("pmcRun").addEventListener("click",run);
 $("pmcExport").addEventListener("click",()=>{if(!latest)run();if(!latest)return;const rows=[["path","final_equity_usd","return_pct","max_drawdown_pct","longest_underwater_days","hit_20pct_capital_loss","hit_10pct_drawdown"],...latest.pathRows];const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="portfolio-monte-carlo-paths.csv";a.click();URL.revokeObjectURL(url)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initPortfolioMonteCarlo,900));else setTimeout(initPortfolioMonteCarlo,900);
})();

(function(){
function initIntegratedPortfolioStress(){
 if(document.getElementById("integratedPortfolioStress"))return;
 const anchor=document.getElementById("portfolioMonteCarloLab")||document.getElementById("multiMarketAllocator")||document.querySelector("footer");
 if(!anchor)return;
 const p=document.createElement("section");p.id="integratedPortfolioStress";p.className="panel";
 p.style.cssText="margin:22px 0;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Integrated Portfolio Stress & Capital Allocation</h2><p class="muted" style="margin:0 0 14px">Uses aligned bundled historical daily returns across available markets. Calculates capped inverse-volatility capital weights, covariance-based portfolio risk and historical 1-day / 5-day loss stress. Research only — no broker orders.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px"><label>Portfolio capital ($)<input id="ipsCapital" type="number" min="1" value="10000" step="100" style="width:100%"></label><label>Risk budget (%)<input id="ipsBudget" type="number" min="0.1" max="100" value="1" step="0.1" style="width:100%"></label><label>Per-market allocation cap (%)<input id="ipsCap" type="number" min="5" max="100" value="35" step="1" style="width:100%"></label><label>Stress multiplier<input id="ipsShock" type="number" min="1" max="5" value="1.5" step="0.1" style="width:100%"></label></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button id="ipsRun" type="button">Run Integrated Stress Test</button><button id="ipsCsv" type="button" class="secondary">Export Allocation & Stress CSV</button></div><div id="ipsSummary" class="muted" aria-live="polite">Ready · load bundled historical data to calculate allocation and stress.</div><div style="overflow:auto;margin-top:12px"><table style="width:100%;border-collapse:collapse;min-width:600px"><thead><tr><th style="text-align:left;padding:8px">Market</th><th style="text-align:right;padding:8px">Ann. volatility</th><th style="text-align:right;padding:8px">Capital weight</th><th style="text-align:right;padding:8px">Capital amount</th><th style="text-align:right;padding:8px">Risk contribution</th></tr></thead><tbody id="ipsRows"><tr><td colspan="5" class="muted">Run the analysis to populate markets.</td></tr></tbody></table></div><p id="ipsNote" class="muted" style="margin:12px 0 0">Stress results are historical observations, not worst-case limits or forecasts. Fees, slippage, funding, liquidity and contract sizing are excluded.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let last=null;
 const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
 function weightsFromVol(vol,cap){
  const raw=vol.map(v=>1/Math.max(v,1e-8)),w=Array(vol.length).fill(0),fixed=Array(vol.length).fill(false);let remaining=1;
  for(let pass=0;pass<vol.length+1;pass++){const total=raw.reduce((s,v,i)=>s+(!fixed[i]?v:0),0);if(total<=0)break;let capped=false;
   raw.forEach((v,i)=>{if(!fixed[i]&&remaining*v/total>cap){w[i]=cap;fixed[i]=true;remaining-=cap;capped=true}});
   if(!capped){raw.forEach((v,i)=>{if(!fixed[i])w[i]=remaining*v/total});remaining=0;break}
  }
  return {w,unallocated:Math.max(0,remaining)};
 }
 function run(){
  try{
   const capital=Number($("ipsCapital").value),budgetPct=Number($("ipsBudget").value),capPct=Number($("ipsCap").value),shock=Number($("ipsShock").value);
   if(!(capital>0&&budgetPct>0&&budgetPct<=100&&capPct>=5&&capPct<=100&&shock>=1&&shock<=5))throw new Error("Inputs check karein: capital, risk budget, allocation cap aur stress multiplier valid hone chahiye.");
   if(typeof dashboardMarketData==="undefined"||!dashboardMarketData)throw new Error("Bundled historical market data abhi available nahi hai.");
   const configs=[["gold_futures","Gold Futures"],["silver","Silver"],["crude_oil","Crude Oil"],["nifty50","NIFTY 50"],["bitcoin","Bitcoin"]];
   const series={};
   configs.forEach(([key,name])=>{const raw=dashboardMarketData[key]?.candles;if(!Array.isArray(raw))return;const rows=raw.map(x=>({date:String(x.date||""),close:Number(x.close)})).filter(x=>x.date&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));const map={};for(let i=1;i<rows.length;i++)map[rows[i].date]=rows[i].close/rows[i-1].close-1;if(Object.keys(map).length>=100)series[name]=map});
   const names=Object.keys(series);if(names.length<2)throw new Error("Kam se kam 2 markets ka 100+ daily return data chahiye.");
   const sets=names.map(n=>new Set(Object.keys(series[n]))),dates=[...sets[0]].filter(d=>sets.every(x=>x.has(d))).sort();if(dates.length<100)throw new Error("Markets ke beech 100+ aligned daily returns nahi mile.");
   const R=names.map(n=>dates.map(d=>series[n][d])),vol=R.map(a=>{const m=avg(a);return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/(a.length-1))*Math.sqrt(252)*100});
   const cap=capPct/100,alloc=weightsFromVol(vol,cap),w=alloc.w;
   const cov=R.map((a,i)=>R.map((b,j)=>{const ma=avg(a),mb=avg(b);return a.reduce((s,x,k)=>s+(x-ma)*(b[k]-mb),0)/(a.length-1)*252}));
   const pv=Math.sqrt(Math.max(0,w.reduce((s,wi,i)=>s+w.reduce((z,wj,j)=>z+wi*wj*cov[i][j],0),0)));
   const mrc=w.map((wi,i)=>pv>0?wi*w.reduce((s,wj,j)=>s+wj*cov[i][j],0)/pv:0),riskTotal=mrc.reduce((s,x)=>s+x,0);
   const port=dates.map((d,k)=>w.reduce((s,wi,i)=>s+wi*R[i][k],0));
   let worst1=0,worst5=0;for(let i=0;i<port.length;i++){worst1=Math.min(worst1,port[i]);if(i>=4){let cum=1;for(let j=i-4;j<=i;j++)cum*=1+port[j];worst5=Math.min(worst5,cum-1)}}
   const budget=capital*budgetPct/100,stress1=Math.abs(Math.min(0,worst1))*capital*shock,stress5=Math.abs(Math.min(0,worst5))*capital*shock;
   const rows=names.map((name,i)=>({name,vol:vol[i],weight:w[i],capital:w[i]*capital,riskShare:riskTotal>0?mrc[i]/riskTotal:0}));
   $("ipsRows").innerHTML=rows.map(x=>'<tr><td style="padding:8px">'+x.name+'</td><td style="padding:8px;text-align:right">'+x.vol.toFixed(2)+'%</td><td style="padding:8px;text-align:right">'+(x.weight*100).toFixed(1)+'%</td><td style="padding:8px;text-align:right">$'+x.capital.toFixed(2)+'</td><td style="padding:8px;text-align:right">'+(x.riskShare*100).toFixed(1)+'%</td></tr>').join("");
   const cards=[["Markets / history",names.length+" · "+dates[0]+" → "+dates[dates.length-1]],["Portfolio annualized volatility",pv.toFixed(2)+"%"],["Risk budget","$"+budget.toFixed(2)],["Worst historical 1-day loss","$"+stress1.toFixed(2)],["Worst historical 5-day loss","$"+stress5.toFixed(2)],["1-day stress vs budget",(budget>0?stress1/budget*100:0).toFixed(1)+"%"],["5-day stress vs budget",(budget>0?stress5/budget*100:0).toFixed(1)+"%"],["Unallocated capital",(alloc.unallocated*100).toFixed(1)+"%"]];
   $("ipsSummary").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">'+cards.map(x=>'<div class="card"><small>'+x[0]+'</small><h3 style="font-size:1.05rem">'+x[1]+'</h3></div>').join("")+'</div>';
   $("ipsNote").textContent="Historical sample: "+dates.length+" aligned sessions. Inverse-volatility weights capped at "+capPct+"% per market; any residual is left unallocated. Risk contribution uses the full sample covariance matrix. Stress loss = worst observed portfolio 1-day / rolling 5-day return × capital × "+shock.toFixed(1)+"; compare with the selected risk budget of $"+budget.toFixed(2)+". Not a maximum-loss guarantee.";
   last={rows,dates,names,volatility:pv,budget,stress1,stress5,worst1,worst5,shock,capital,budgetPct,capPct,weights:w};
  }catch(e){$("ipsSummary").textContent=e.message||String(e)}
 }
 $("ipsRun").addEventListener("click",run);
 ["ipsCapital","ipsBudget","ipsCap","ipsShock"].forEach(id=>$(id).addEventListener("change",()=>{if(last)run()}));
 $("ipsCsv").addEventListener("click",()=>{if(!last)run();if(!last)return;const rows=[["Market","Annualized volatility pct","Capital weight pct","Capital amount","Risk contribution pct"],...last.rows.map(x=>[x.name,x.vol,(x.weight*100).toFixed(3),x.capital.toFixed(2),(x.riskShare*100).toFixed(3)]),[],["Metric","Value"],["Aligned start",last.dates[0]],["Aligned end",last.dates[last.dates.length-1]],["Portfolio annualized volatility pct",last.volatility],["Risk budget USD",last.budget],["Worst historical 1-day return pct",last.worst1*100],["Worst historical 5-day return pct",last.worst5*100],["Stress multiplier",last.shock],["Stressed 1-day loss USD",last.stress1],["Stressed 5-day loss USD",last.stress5]];const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="integrated-portfolio-stress-allocation.csv";a.click();URL.revokeObjectURL(url)});
 run();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initIntegratedPortfolioStress,1100));else setTimeout(initIntegratedPortfolioStress,1100);
})();
(function(){
function initCustomMarketShockLab(){
 if(document.getElementById("customMarketShockLab"))return;
 const anchor=document.getElementById("integratedPortfolioStress");if(!anchor)return;
 const p=document.createElement("section");p.id="customMarketShockLab";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 const markets=[["Gold Futures",-5],["Silver",-8],["Crude Oil",-10],["NIFTY 50",-6],["Bitcoin",-15]];
 p.innerHTML='<h2 style="margin:0 0 6px">Custom Cross-Market Shock Scenario</h2><p class="muted" style="margin:0 0 14px">Apply simultaneous user-defined price shocks to the capital allocation calculated above. Enter negative values for losses and positive values for gains. Illustrative what-if scenario only.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+markets.map((m,i)=>'<label>'+m[0]+' shock (%)<input id="cmsShock'+i+'" type="number" min="-100" max="100" step="0.5" value="'+m[1]+'" style="width:100%"></label>').join("")+'</div><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button type="button" id="cmsRun">Calculate Combined Shock</button><button type="button" class="secondary" id="cmsCsv">Export Scenario CSV</button></div><div id="cmsResult" class="muted" aria-live="polite">Run Integrated Portfolio Stress & Capital Allocation first, then apply scenario shocks.</div><p id="cmsNote" class="muted" style="margin:10px 0 0">This simple scenario assumes each market receives its specified shock simultaneously. It does not model intraday path, liquidity, leverage, options convexity or forced liquidation.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let result=null;
 function run(){
  const body=document.getElementById("ipsRows");if(!body||!body.querySelector("tr")||body.innerText.includes("Run the analysis")){$("cmsResult").textContent="Pehle upar Integrated Portfolio Stress & Capital Allocation ka analysis run karein.";return}
  const rows=[...body.querySelectorAll("tr")].map(tr=>{const c=tr.querySelectorAll("td");if(c.length<5)return null;return {name:c[0].textContent.trim(),weight:parseFloat(c[2].textContent)/100,capital:Number(c[3].textContent.replace(/[$,]/g,""))}}).filter(Boolean);
  if(!rows.length){$("cmsResult").textContent="Portfolio allocation table available nahi hai.";return}
  const shocks=markets.map((m,i)=>({name:m[0],shock:Number($("cmsShock"+i).value)}));
  if(shocks.some(x=>!Number.isFinite(x.shock)||x.shock< -100||x.shock>100)){$("cmsResult").textContent="Har market shock -100% se +100% ke beech hona chahiye.";return}
  const active=rows.map(r=>{const x=shocks.find(s=>s.name===r.name||r.name.includes(s.name));return {...r,shock:x?x.shock:0,pnl:r.capital*(x?x.shock:0)/100}});
  const pnl=active.reduce((s,x)=>s+x.pnl,0),invested=active.reduce((s,x)=>s+x.capital,0),capital=Number(document.getElementById("ipsCapital")?.value)||invested,budget=capital*(Number(document.getElementById("ipsBudget")?.value)||1)/100,loss=Math.max(0,-pnl);
  const pct=capital>0?pnl/capital*100:0,util=budget>0?loss/budget*100:0;
  $("cmsResult").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">'+[['Scenario P&L', (pnl<0?"-$":"$")+Math.abs(pnl).toFixed(2)],['Portfolio return',pct.toFixed(2)+'%'],['Loss vs risk budget',util.toFixed(1)+'%'],['Allocated capital','$'+invested.toFixed(2)]].map(x=>'<div class="card"><small>'+x[0]+'</small><h3>'+x[1]+'</h3></div>').join("")+'</div><div style="overflow:auto;margin-top:10px"><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:7px">Market</th><th style="text-align:right;padding:7px">Shock</th><th style="text-align:right;padding:7px">Estimated P&L</th></tr></thead><tbody>'+active.map(x=>'<tr><td style="padding:7px">'+x.name+'</td><td style="padding:7px;text-align:right">'+x.shock.toFixed(1)+'%</td><td style="padding:7px;text-align:right">'+(x.pnl<0?"-$":"$")+Math.abs(x.pnl).toFixed(2)+'</td></tr>').join("")+'</tbody></table></div><p class="muted">'+(loss<=budget?'Within selected risk budget under this scenario.':'WARNING: scenario loss exceeds selected risk budget.')+'</p>';
  $("cmsNote").textContent="Scenario P&L is the sum of allocated capital × user-entered market shock. Unallocated capital is treated as cash with zero shock. Not a forecast or guaranteed maximum loss.";
  result={active,pnl,pct,loss,budget,util,capital,invested};
 }
 $("cmsRun").addEventListener("click",run);
 $("cmsCsv").addEventListener("click",()=>{if(!result)run();if(!result)return;const rows=[["Market","Capital allocation USD","Shock pct","Estimated P&L USD"],...result.active.map(x=>[x.name,x.capital.toFixed(2),x.shock.toFixed(2),x.pnl.toFixed(2)]),[],["Scenario P&L USD",result.pnl.toFixed(2)],["Portfolio return pct",result.pct.toFixed(2)],["Risk budget USD",result.budget.toFixed(2)],["Loss as pct of risk budget",result.util.toFixed(2)]];const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="custom-cross-market-shock.csv";a.click();URL.revokeObjectURL(url)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initCustomMarketShockLab,1400));else setTimeout(initCustomMarketShockLab,1400);
})();
(function(){
function initDynamicPositionSizer(){
 if(document.getElementById("dynamicPositionSizer"))return;
 const anchor=document.getElementById("customMarketShockLab")||document.getElementById("integratedPortfolioStress");if(!anchor)return;
 const p=document.createElement("section");p.id="dynamicPositionSizer";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Dynamic Risk-Based Position Sizing</h2><p class="muted" style="margin:0 0 14px">Calculate a position size from stop distance, per-unit point value, transaction costs, portfolio risk and daily loss capacity. Generic units only — not broker contract or lot sizing.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(155px,1fr));gap:10px">'+[
 ["Capital ($)","dpsCapital","10000","0.01"],["Risk per trade (%)","dpsRisk","0.25","0.01"],["Max allocation (%)","dpsAlloc","20","0.1"],["Entry price","dpsEntry","100","0.0001"],["Stop price","dpsStop","98","0.0001"],["Point value per unit","dpsPoint","1","0.0001"],["Round-trip cost per unit ($)","dpsCost","0.05","0.0001"],["Existing open risk ($)","dpsOpen","0","0.01"],["Today realized P&L ($)","dpsRealized","0","0.01"],["Daily loss limit (%)","dpsDaily","2","0.01"],["Quantity step","dpsStep","0.01","0.000001"]
 ].map(x=>'<label style="display:block">'+x[0]+'<input id="'+x[1]+'" type="number" step="'+x[3]+'" value="'+x[2]+'" style="width:100%;box-sizing:border-box"></label>').join("")+'</div><div style="display:flex;gap:10px;flex-wrap:wrap;margin:14px 0"><button type="button" id="dpsCalc">Calculate Safe Quantity</button><button type="button" class="secondary" id="dpsCsv">Export Sizing CSV</button></div><div id="dpsResult" class="muted" aria-live="polite">Enter trade and account inputs, then calculate.</div><p class="muted" style="margin:10px 0 0">Sizing assumes linear P&L and the entered per-unit point value. Gaps, slippage beyond entered costs, leverage, margin, contract multipliers and broker minimums may change actual risk. Always verify against broker specifications.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let last=null;
 function calc(){
  const v={capital:+$("dpsCapital").value,risk:+$("dpsRisk").value,alloc:+$("dpsAlloc").value,entry:+$("dpsEntry").value,stop:+$("dpsStop").value,point:+$("dpsPoint").value,cost:+$("dpsCost").value,open:+$("dpsOpen").value,realized:+$("dpsRealized").value,daily:+$("dpsDaily").value,step:+$("dpsStep").value};
  if(Object.values(v).some(x=>!Number.isFinite(x))||v.capital<=0||v.risk<=0||v.risk>100||v.alloc<=0||v.alloc>100||v.entry<=0||v.stop<=0||v.entry===v.stop||v.point<=0||v.cost<0||v.open<0||v.daily<=0||v.daily>100||v.step<=0){$("dpsResult").textContent="Inputs check karein: capital, prices, point value aur step positive hon; risk/allocation/daily limits 0–100% mein hon.";last=null;return}
  const perUnit=Math.abs(v.entry-v.stop)*v.point+v.cost;
  const tradeBudget=v.capital*v.risk/100;
  const dailyLimit=v.capital*v.daily/100;
  const dailyLoss=Math.max(0,-v.realized);
  const dailyRemaining=Math.max(0,dailyLimit-dailyLoss-v.open);
  const riskAvailable=Math.max(0,Math.min(tradeBudget,dailyRemaining-v.open));
  const allocationCash=v.capital*v.alloc/100;
  const raw=Math.min(riskAvailable/perUnit,allocationCash/v.entry);
  const qty=Math.floor((raw+1e-10)/v.step)*v.step;
  const riskUsed=qty*perUnit,notional=qty*v.entry,remainingDaily=Math.max(0,dailyLimit-dailyLoss-v.open-riskUsed);
  const fmt=x=>x.toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2});
  last={...v,perUnit,tradeBudget,dailyLimit,dailyRemaining,riskAvailable,allocationCash,raw,qty,riskUsed,notional,remainingDaily};
  $("dpsResult").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['Suggested quantity',qty.toFixed(6)],['Estimated stop risk','$'+fmt(riskUsed)],['Position notional','$'+fmt(notional)],['Risk budget available','$'+fmt(riskAvailable)],['Daily loss capacity left','$'+fmt(remainingDaily)]].map(x=>'<div class="card"><small>'+x[0]+'</small><h3>'+x[1]+'</h3></div>').join("")+'</div><p style="margin:12px 0 0"><b>'+(qty>0?'Sizing calculated — verify broker contract specs before use.':'NO TRADE — risk capacity or allocation cap is insufficient.')+'</b></p><p class="muted">Per-unit stop risk: $'+fmt(perUnit)+' · Trade risk cap: $'+fmt(tradeBudget)+' · Daily loss limit: $'+fmt(dailyLimit)+' · Daily loss already used (realized + open risk): $'+fmt(dailyLoss+v.open)+'</p>';
 }
 $("dpsCalc").addEventListener("click",calc);
 $("dpsCsv").addEventListener("click",()=>{if(!last)calc();if(!last)return;const rows=[["Metric","Value"],["Suggested quantity",last.qty],["Estimated stop risk USD",last.riskUsed],["Position notional USD",last.notional],["Risk available USD",last.riskAvailable],["Daily remaining after trade USD",last.remainingDaily],["Per unit stop risk USD",last.perUnit],["Entry price",last.entry],["Stop price",last.stop],["Point value per unit",last.point],["Round trip cost per unit USD",last.cost]];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(",")).join("\r\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="dynamic-position-sizing.csv";a.click();URL.revokeObjectURL(url)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initDynamicPositionSizer,1700));else setTimeout(initDynamicPositionSizer,1700);
})();
(function(){
function initPortfolioPositionOptimizer(){
 if(document.getElementById("portfolioPositionOptimizer"))return;
 const anchor=document.getElementById("dynamicPositionSizer")||document.getElementById("customMarketShockLab")||document.getElementById("integratedPortfolioStress");if(!anchor)return;
 const p=document.createElement("section");p.id="portfolioPositionOptimizer";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Portfolio Optimizer · Market-wise Position Sizing</h2><p class="muted" style="margin:0 0 14px">Uses the latest Integrated Portfolio Stress allocation. Splits the total risk budget by market capital weights, then calculates generic units from each market’s entry, stop distance, point value and round-trip cost.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px"><label>Total portfolio risk budget (%)<input id="ppoBudget" type="number" min="0.01" max="100" step="0.01" value="1" style="width:100%"></label><label>Maximum total risk used (%)<input id="ppoMax" type="number" min="0.01" max="100" step="0.01" value="1" style="width:100%"></label></div><div style="overflow:auto;margin-top:12px"><table style="width:100%;border-collapse:collapse;min-width:780px"><thead><tr><th style="text-align:left;padding:8px">Market</th><th style="text-align:right;padding:8px">Capital allocation</th><th style="text-align:right;padding:8px">Entry / reference</th><th style="text-align:right;padding:8px">Stop distance (points)</th><th style="text-align:right;padding:8px">Point value / unit</th><th style="text-align:right;padding:8px">Round-trip cost / unit</th><th style="text-align:right;padding:8px">Suggested units</th><th style="text-align:right;padding:8px">Risk used</th></tr></thead><tbody id="ppoRows"><tr><td colspan="8" class="muted">Run Integrated Portfolio Stress & Capital Allocation first.</td></tr></tbody></table></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button type="button" id="ppoCalc">Optimize Market Positions</button><button type="button" class="secondary" id="ppoCsv">Export Optimized Positions CSV</button></div><div id="ppoSummary" class="muted" aria-live="polite">Waiting for portfolio allocation.</div><p class="muted" style="margin:10px 0 0">Important: generic units only. Enter actual instrument-specific point values and costs. This does not know broker lot sizes, contract multipliers, margin, leverage, tick values, currency conversion or liquidity. No orders are placed.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let result=null,markets=[];
 function sync(){
  const rows=[...document.querySelectorAll("#ipsRows tr")].map(tr=>{const c=tr.querySelectorAll("td");if(c.length<5)return null;return {name:c[0].textContent.trim(),weight:parseFloat(c[2].textContent)/100,capital:Number(c[3].textContent.replace(/[$,]/g,""))}}).filter(x=>x&&Number.isFinite(x.weight)&&Number.isFinite(x.capital));
  if(!rows.length){$("ppoRows").innerHTML='<tr><td colspan="8" class="muted">Pehle upar Integrated Portfolio Stress & Capital Allocation run karein.</td></tr>';markets=[];return false}
  markets=rows;
  $("ppoRows").innerHTML=rows.map((x,i)=>'<tr data-idx="'+i+'"><td style="padding:8px">'+x.name+'</td><td style="padding:8px;text-align:right">$'+x.capital.toFixed(2)+' ('+(x.weight*100).toFixed(1)+'%)</td><td style="padding:6px"><input type="number" min="0.000001" step="any" id="ppoEntry'+i+'" value="100" style="width:105px"></td><td style="padding:6px"><input type="number" min="0.000001" step="any" id="ppoStop'+i+'" value="2" style="width:105px"></td><td style="padding:6px"><input type="number" min="0.000001" step="any" id="ppoPoint'+i+'" value="1" style="width:105px"></td><td style="padding:6px"><input type="number" min="0" step="any" id="ppoCost'+i+'" value="0.05" style="width:105px"></td><td id="ppoQty'+i+'" style="padding:8px;text-align:right">—</td><td id="ppoRisk'+i+'" style="padding:8px;text-align:right">—</td></tr>').join("");
  result=null;$("ppoSummary").textContent="Portfolio allocation loaded. Enter correct instrument values and calculate.";
  return true;
 }
 function calc(){
  if(!markets.length&&!sync())return;
  const totalCap=markets.reduce((s,x)=>s+x.capital,0),baseCapital=Number(document.getElementById("ipsCapital")?.value)||totalCap,budgetPct=Number($("ppoBudget").value),maxPct=Number($("ppoMax").value);
  if(!(baseCapital>0&&budgetPct>0&&budgetPct<=100&&maxPct>0&&maxPct<=100)){$("ppoSummary").textContent="Risk budget inputs valid karein (0–100%).";return}
  const totalBudget=baseCapital*budgetPct/100,maxRisk=baseCapital*maxPct/100;
  const rows=markets.map((m,i)=>{const entry=Number($("ppoEntry"+i).value),stop=Number($("ppoStop"+i).value),point=Number($("ppoPoint"+i).value),cost=Number($("ppoCost"+i).value),budget=totalBudget*m.weight,perUnit=stop*point+cost,qty=entry>0&&stop>0&&point>0&&cost>=0?Math.floor((budget/perUnit)*1000000)/1000000:0;return {...m,entry,stop,point,cost,budget,perUnit,qty,risk:qty*perUnit,valid:entry>0&&stop>0&&point>0&&cost>=0}});
  const used=rows.reduce((s,x)=>s+x.risk,0),over=used>maxRisk+1e-8;
  rows.forEach((x,i)=>{$("ppoQty"+i).textContent=x.valid?x.qty.toFixed(4):"Check inputs";$("ppoRisk"+i).textContent=x.valid?"$"+x.risk.toFixed(2):"—"});
  $("ppoSummary").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">'+[['Total risk budget','$'+totalBudget.toFixed(2)],['Estimated risk used','$'+used.toFixed(2)],['Maximum allowed risk','$'+maxRisk.toFixed(2)],['Unused risk budget','$'+Math.max(0,totalBudget-used).toFixed(2)]].map(x=>'<div class="card"><small>'+x[0]+'</small><h3>'+x[1]+'</h3></div>').join("")+'</div><p><b>'+(rows.some(x=>!x.valid)?'CHECK INPUTS — one or more market inputs are invalid.':over?'WARNING — calculated risk exceeds maximum allowed risk.':'Portfolio sizing calculated — no orders placed.')+'</b></p><p class="muted">Risk allocation follows capital weights from the latest historical inverse-volatility portfolio allocation. Re-run the Integrated Stress analysis after changing its capital or market cap.</p>';
  result={rows,totalBudget,used,maxRisk,baseCapital,budgetPct,maxPct}; 
 }
 $("ppoCalc").addEventListener("click",calc);
 $("ppoCsv").addEventListener("click",()=>{if(!result)calc();if(!result)return;const rows=[["Market","Capital allocation USD","Capital weight pct","Entry reference","Stop distance points","Point value per unit","Round-trip cost per unit","Suggested generic units","Estimated stop risk USD"],...result.rows.map(x=>[x.name,x.capital.toFixed(2),(x.weight*100).toFixed(3),x.entry,x.stop,x.point,x.cost,x.qty.toFixed(6),x.risk.toFixed(2)]),[],["Total risk budget USD",result.totalBudget.toFixed(2)],["Estimated risk used USD",result.used.toFixed(2)],["Maximum allowed risk USD",result.maxRisk.toFixed(2)]];const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="portfolio-market-position-optimizer.csv";a.click();URL.revokeObjectURL(url)});
 const runBtn=document.getElementById("ipsRun");if(runBtn)runBtn.addEventListener("click",()=>setTimeout(sync,0));
 if(document.querySelector("#ipsRows tr td")&&!document.querySelector("#ipsRows").innerText.includes("Run the analysis"))sync();
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initPortfolioPositionOptimizer,1900));else setTimeout(initPortfolioPositionOptimizer,1900);
})();
(function(){
function initOptimizerValidationLab(){
 if(document.getElementById("optimizerValidationLab"))return;
 const anchor=document.getElementById("portfolioPositionOptimizer")||document.getElementById("dynamicPositionSizer")||document.getElementById("integratedPortfolioStress");if(!anchor)return;
 const p=document.createElement("section");p.id="optimizerValidationLab";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Optimizer Validation · Walk-Forward + Monte Carlo</h2><p class="muted" style="margin:0 0 14px">Tests a fixed inverse-volatility portfolio allocation on three chronological out-of-sample windows, then block-bootstraps only those OOS daily returns. No parameter search or broker execution.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px"><label>Training lookback (sessions)<input id="ovLook" type="number" min="60" max="500" value="90" step="5" style="width:100%"></label><label>Rebalance frequency (sessions)<input id="ovFreq" type="number" min="5" max="126" value="21" step="1" style="width:100%"></label><label>Max weight per market (%)<input id="ovCap" type="number" min="10" max="100" value="35" step="1" style="width:100%"></label><label>Trading cost per side (%)<input id="ovCost" type="number" min="0" max="1" value="0.05" step="0.01" style="width:100%"></label><label>Monte Carlo paths<input id="ovPaths" type="number" min="100" max="5000" value="500" step="100" style="width:100%"></label><label>Drawdown breach threshold (%)<input id="ovDD" type="number" min="1" max="90" value="20" step="1" style="width:100%"></label></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button type="button" id="ovRun">Run OOS Validation + Monte Carlo</button><button type="button" class="secondary" id="ovCsv">Export Validation CSV</button></div><div id="ovSummary" class="muted" aria-live="polite">Ready · requires at least two markets and sufficient aligned daily history.</div><div id="ovWindows" style="overflow:auto;margin-top:12px"></div><p id="ovNote" class="muted" style="margin:12px 0 0">Monte Carlo is a resampling sensitivity analysis, not a forecast. OOS windows are chronological; historical returns may still contain regime bias. Fees beyond entered turnover costs, financing, liquidity and contract sizing are excluded.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let result=null;
 const avg=a=>a.reduce((s,x)=>s+x,0);
 function getData(){
  const defs=[["gold_futures","Gold Futures"],["silver","Silver"],["crude_oil","Crude Oil"],["nifty50","NIFTY 50"],["bitcoin","Bitcoin"]],maps={};
  if(typeof dashboardMarketData==="undefined"||!dashboardMarketData)throw new Error("Bundled historical market data is not loaded.");
  defs.forEach(([key,name])=>{const raw=dashboardMarketData[key]?.candles;if(!Array.isArray(raw))return;const rows=raw.map(x=>({date:String(x.date||""),close:Number(x.close)})).filter(x=>x.date&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));const m={};for(let i=1;i<rows.length;i++)m[rows[i].date]=rows[i].close/rows[i-1].close-1;if(Object.keys(m).length>=100)maps[name]=m});
  const names=Object.keys(maps);if(names.length<2)throw new Error("At least two markets with 100+ daily returns are required.");
  const sets=names.map(n=>new Set(Object.keys(maps[n]))),dates=[...sets[0]].filter(d=>sets.every(s=>s.has(d))).sort();if(dates.length<300)throw new Error("At least 300 aligned sessions are required for training plus three OOS windows.");
  return {names,dates,R:dates.map(d=>names.map(n=>maps[n][d]))};
 }
 function inverseVol(hist,cap){
  const n=hist[0].length,inv=Array(n).fill(0);
  for(let j=0;j<n;j++){const a=hist.map(r=>r[j]),m=avg(a),v=Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/Math.max(1,a.length-1));inv[j]=v>1e-10?1/v:0}
  const w=Array(n).fill(0),free=inv.map((x,i)=>i).filter(i=>inv[i]>0);let left=1;
  for(let pass=0;pass<n+1&&free.length;pass++){const total=free.reduce((s,i)=>s+inv[i],0);if(total<=0)break;const capped=free.filter(i=>left*inv[i]/total>cap+1e-12);if(!capped.length){free.forEach(i=>w[i]=left*inv[i]/total);left=0;break}capped.forEach(i=>{w[i]=cap;left-=cap});for(let k=free.length-1;k>=0;k--)if(capped.includes(free[k]))free.splice(k,1)}
  return {w,unallocated:Math.max(0,left)};
 }
 function stats(rows){
  let eq=1,peak=1,dd=0;const rs=rows.map(x=>x.r);for(const r of rs){eq*=1+r;peak=Math.max(peak,eq);dd=Math.min(dd,eq/peak-1)}
  const m=avg(rs),v=rs.reduce((s,x)=>s+(x-m)**2,0)/Math.max(1,rs.length-1),sorted=[...rs].sort((a,b)=>a-b),tail=Math.max(1,Math.ceil(rs.length*.05));
  return {from:rows[0].date,to:rows[rows.length-1].date,n:rows.length,ret:(eq-1)*100,dd:dd*100,vol:Math.sqrt(v*252)*100,sharpe:v>0?m/Math.sqrt(v)*Math.sqrt(252):0,var95:-sorted[Math.floor((sorted.length-1)*.05)]*100,es95:-avg(sorted.slice(0,tail))*100,eq};
 }
 function run(){
  try{
   const d=getData(),look=Math.max(60,Math.min(500,Math.floor(+$("ovLook").value))),freq=Math.max(5,Math.min(126,Math.floor(+$("ovFreq").value))),capPct=+$("ovCap").value,costPct=+$("ovCost").value,paths=Math.max(100,Math.min(5000,Math.floor(+$("ovPaths").value))),ddLimit=+$("ovDD").value;
   if(!(look>=60&&capPct>=10&&capPct<=100&&capPct*d.names.length>=100&&costPct>=0&&costPct<=1&&ddLimit>=1&&ddLimit<=90))throw new Error("Parameters check karein. Per-market cap itna ho ki full allocation possible ho.");
   const start=look,remaining=d.dates.length-start,foldSize=Math.floor(remaining/3);if(foldSize<30)throw new Error("Each OOS window needs at least 30 sessions.");
   const windows=[],all=[];
   for(let fold=0;fold<3;fold++){
    const begin=start+fold*foldSize,end=fold===2?d.dates.length:begin+foldSize,rows=[];let w=Array(d.names.length).fill(1/d.names.length),lastRebalance=begin-freq;
    for(let t=begin;t<end;t++){
     if(t-lastRebalance>=freq){const next=inverseVol(d.R.slice(Math.max(0,t-look),t),capPct/100).w;const turnover=next.reduce((s,x,i)=>s+Math.abs(x-w[i]),0);w=next;lastRebalance=t;var tradingCost=turnover*costPct/100}
     else tradingCost=0;
     const gross=w.reduce((s,x,i)=>s+x*d.R[t][i],0),net=gross-tradingCost;
     rows.push({date:d.dates[t],r:net});
    }
    const st=stats(rows);windows.push({window:fold+1,...st});all.push(...rows);
   }
   const overall=stats(all),ret=all.map(x=>x.r),seed=20261208;let state=seed>>>0;const rand=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296};
   const terminal=[],maxDDs=[],block=5,horizon=ret.length;
   for(let pth=0;pth<paths;pth++){let eq=1,peak=1,dd=0,done=0;while(done<horizon){const startIdx=Math.floor(rand()*ret.length);for(let k=0;k<block&&done<horizon;k++,done++){const r=ret[(startIdx+k)%ret.length];eq*=1+r;peak=Math.max(peak,eq);dd=Math.min(dd,eq/peak-1)}}terminal.push(eq);maxDDs.push(dd)}
   const sorted=[...terminal].sort((a,b)=>a-b),dds=[...maxDDs].sort((a,b)=>a-b),q=x=>sorted[Math.min(sorted.length-1,Math.floor((sorted.length-1)*x))],qdd=x=>dds[Math.min(dds.length-1,Math.floor((dds.length-1)*x))],breach=maxDDs.filter(x=>x<=-ddLimit/100).length/paths*100,positive=terminal.filter(x=>x>1).length/paths*100;
   const mc={paths,block,horizon,median:(q(.5)-1)*100,p05:(q(.05)-1)*100,p95:(q(.95)-1)*100,ddMedian:qdd(.5)*100,dd95:qdd(.95)*100,breach,positive,terminal};
   $("ovSummary").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['OOS total return',overall.ret.toFixed(2)+'%'],['OOS max drawdown',overall.dd.toFixed(2)+'%'],['OOS annualized volatility',overall.vol.toFixed(2)+'%'],['OOS Sharpe (daily)',overall.sharpe.toFixed(2)],['MC median return',mc.median.toFixed(2)+'%'],['MC 5th–95th return',mc.p05.toFixed(2)+'% to '+mc.p95.toFixed(2)+'%'],['MC drawdown breach',mc.breach.toFixed(1)+'%'],['Positive MC paths',mc.positive.toFixed(1)+'%']].map(x=>'<div class="card"><small>'+x[0]+'</small><h3 style="font-size:1.05rem">'+x[1]+'</h3></div>').join("")+'</div>';
   $("ovWindows").innerHTML='<table style="width:100%;border-collapse:collapse;min-width:650px"><thead><tr><th style="text-align:left;padding:8px">OOS window</th><th style="text-align:left;padding:8px">Dates</th><th style="text-align:right;padding:8px">Return</th><th style="text-align:right;padding:8px">Max DD</th><th style="text-align:right;padding:8px">Sharpe</th><th style="text-align:right;padding:8px">Trades days</th></tr></thead><tbody>'+windows.map(x=>'<tr><td style="padding:8px">'+x.window+'</td><td style="padding:8px">'+x.from+' → '+x.to+'</td><td style="padding:8px;text-align:right">'+x.ret.toFixed(2)+'%</td><td style="padding:8px;text-align:right">'+x.dd.toFixed(2)+'%</td><td style="padding:8px;text-align:right">'+x.sharpe.toFixed(2)+'</td><td style="padding:8px;text-align:right">'+x.n+'</td></tr>').join("")+'</tbody></table><p class="muted">Monte Carlo: '+paths+' deterministic 5-session block-bootstrap paths; median max DD '+mc.ddMedian.toFixed(2)+'%, 95th percentile max DD '+mc.dd95.toFixed(2)+'%. Drawdown breach threshold '+ddLimit+'%.</p>';
   $("ovNote").textContent="Markets: "+d.names.join(", ")+". Aligned data: "+d.dates[0]+" to "+d.dates[d.dates.length-1]+". Training lookback "+look+" sessions; rebalance every "+freq+" sessions; cap "+capPct+"%; cost "+costPct+"% per side. Three chronological OOS windows use only prior data for each allocation update. Monte Carlo resamples 5-session blocks from pooled OOS daily returns; results are sensitivity estimates, not forecasts.";
   result={names:d.names,windows,overall,mc,look,freq,capPct,costPct,ddLimit,dates:d.dates};
  }catch(e){$("ovSummary").textContent=e.message||String(e);$("ovWindows").innerHTML="";result=null}
 }
 $("ovRun").addEventListener("click",run);
 $("ovCsv").addEventListener("click",()=>{if(!result)run();if(!result)return;const rows=[["Window","From","To","Sessions","Return pct","Max drawdown pct","Annualized volatility pct","Sharpe","VaR95 pct","ES95 pct"],...result.windows.map(x=>[x.window,x.from,x.to,x.n,x.ret.toFixed(4),x.dd.toFixed(4),x.vol.toFixed(4),x.sharpe.toFixed(4),x.var95.toFixed(4),x.es95.toFixed(4)]),[],["Monte Carlo metric","Value"],["Paths",result.mc.paths],["Block length",result.mc.block],["Median return pct",result.mc.median],["5th percentile return pct",result.mc.p05],["95th percentile return pct",result.mc.p95],["Median max drawdown pct",result.mc.ddMedian],["95th percentile max drawdown pct",result.mc.dd95],["Drawdown breach probability pct",result.mc.breach],["Positive paths pct",result.mc.positive]];const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="optimizer-walkforward-montecarlo.csv";a.click();URL.revokeObjectURL(url)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initOptimizerValidationLab,2200));else setTimeout(initOptimizerValidationLab,2200);
})();
(function(){
function initEventImpactResearch(){
 if(document.getElementById("eventImpactResearch"))return;
 const anchor=document.getElementById("optimizerValidationLab")||document.getElementById("portfolioPositionOptimizer");if(!anchor)return;
 const p=document.createElement("section");p.id="eventImpactResearch";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">News & Economic Events · Historical Impact Research</h2><p class="muted" style="margin:0 0 14px">Import verified event dates from your calendar or CSV. Measures historical market returns and volatility around those dates. No live news feed or automatic event classification is implied.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:10px"><label>Market<select id="eirMarket" style="width:100%"><option value="gold_futures">Gold Futures</option><option value="silver">Silver</option><option value="crude_oil">Crude Oil</option><option value="nifty50">NIFTY 50</option><option value="bitcoin">Bitcoin</option></select></label><label>Pre-event window (sessions)<input id="eirPre" type="number" min="1" max="60" value="5" style="width:100%"></label><label>Post-event window (sessions)<input id="eirPost" type="number" min="1" max="60" value="5" style="width:100%"></label></div><label style="display:block;margin-top:12px">Event list — one per line: YYYY-MM-DD,Category,Event name<textarea id="eirEvents" rows="6" style="width:100%;box-sizing:border-box" placeholder="2024-09-18,Central Bank,Fed rate decision&#10;2025-02-07,Inflation,US CPI release"></textarea></label><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><button type="button" id="eirRun">Analyze Historical Event Impact</button><button type="button" class="secondary" id="eirCsv">Export Event Study CSV</button></div><div id="eirSummary" class="muted" aria-live="polite">Paste your verified historical event dates, then run the study.</div><div id="eirRows" style="overflow:auto;margin-top:12px"></div><p id="eirNote" class="muted" style="margin:12px 0 0">Event windows are observational, not causal. Events can overlap; other news, market regimes and scheduled releases may confound results. Events outside available history or too close to data boundaries are skipped.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let result=null;
 const names={gold_futures:"Gold Futures",silver:"Silver",crude_oil:"Crude Oil",nifty50:"NIFTY 50",bitcoin:"Bitcoin"};
 function run(){
  try{
   if(typeof dashboardMarketData==="undefined"||!dashboardMarketData)throw new Error("Historical market data loaded nahi hai. Pehle market data refresh/load karein.");
   const key=$("eirMarket").value,raw=dashboardMarketData[key]?.candles;if(!Array.isArray(raw))throw new Error("Selected market ka historical candle data available nahi hai.");
   const data=raw.map(x=>({date:String(x.date||""),close:Number(x.close)})).filter(x=>/^\d{4}-\d{2}-\d{2}/.test(x.date)&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));
   const pre=Math.max(1,Math.min(60,Math.floor(+$("eirPre").value))),post=Math.max(1,Math.min(60,Math.floor(+$("eirPost").value)));
   if(data.length<pre+post+10)throw new Error("Selected market history event windows ke liye insufficient hai.");
   const events=$("eirEvents").value.split(/\r?\n/).map(line=>{const z=line.split(",").map(x=>x.trim());return {date:z[0],category:z[1]||"Unclassified",name:z.slice(2).join(",")||"Event"}}).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date));
   if(!events.length)throw new Error("Valid event dates add karein: YYYY-MM-DD,Category,Event name");
   const rows=[],skipped=[];
   events.forEach(ev=>{
    let i=data.findIndex(x=>x.date.slice(0,10)>=ev.date);
    if(i<pre||i<0||i+post>=data.length){skipped.push({...ev,reason:"Insufficient history around date"});return}
    const base=data[i-1].close,preBase=data[i-pre-1]?.close;if(!base||!preBase){skipped.push({...ev,reason:"Missing pre-event baseline"});return}
    const eventDay=(data[i].close/base-1)*100,postRet=(data[i+post].close/base-1)*100,preRet=(base/preBase-1)*100;
    const daily=[];for(let j=i-pre;j<i+post;j++)daily.push(data[j].close/data[j-1].close-1);
    const before=daily.slice(0,pre),after=daily.slice(pre),sd=a=>{const m=a.reduce((s,x)=>s+x,0)/a.length;return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/Math.max(1,a.length-1))*Math.sqrt(252)*100};
    rows.push({...ev,matchedDate:data[i].date.slice(0,10),preRet,eventDay,postRet,preVol:sd(before),postVol:sd(after)});
   });
   if(!rows.length)throw new Error("Koi event valid event window ke saath match nahi hua. Dates/history check karein.");
   const mean=k=>rows.reduce((s,x)=>s+x[k],0)/rows.length,group={};rows.forEach(x=>(group[x.category]??=[]).push(x));
   const cats=Object.entries(group).map(([name,a])=>({name,n:a.length,event: a.reduce((s,x)=>s+x.eventDay,0)/a.length,post:a.reduce((s,x)=>s+x.postRet,0)/a.length,vol:a.reduce((s,x)=>s+x.postVol,0)/a.length}));
   $("eirSummary").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['Events analyzed',rows.length],['Skipped events',skipped.length],['Avg event-day return',mean("eventDay").toFixed(2)+'%'],['Avg post-window return',mean("postRet").toFixed(2)+'%'],['Avg post-window annualized vol',mean("postVol").toFixed(2)+'%']].map(x=>'<div class="card"><small>'+x[0]+'</small><h3>'+x[1]+'</h3></div>').join("")+'</div>';
   $("eirRows").innerHTML='<h3>Event-by-event results</h3><table style="width:100%;border-collapse:collapse;min-width:780px"><thead><tr><th style="text-align:left;padding:7px">Event / category</th><th style="text-align:left;padding:7px">Matched date</th><th style="text-align:right;padding:7px">Pre return</th><th style="text-align:right;padding:7px">Event day</th><th style="text-align:right;padding:7px">Post return</th><th style="text-align:right;padding:7px">Post vol.</th></tr></thead><tbody>'+rows.map(x=>'<tr><td style="padding:7px">'+x.name+'<br><small>'+x.category+'</small></td><td style="padding:7px">'+x.matchedDate+'</td><td style="padding:7px;text-align:right">'+x.preRet.toFixed(2)+'%</td><td style="padding:7px;text-align:right">'+x.eventDay.toFixed(2)+'%</td><td style="padding:7px;text-align:right">'+x.postRet.toFixed(2)+'%</td><td style="padding:7px;text-align:right">'+x.postVol.toFixed(2)+'%</td></tr>').join("")+'</tbody></table><h3 style="margin-top:14px">Category averages</h3><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:7px">Category</th><th style="text-align:right;padding:7px">Events</th><th style="text-align:right;padding:7px">Avg event day</th><th style="text-align:right;padding:7px">Avg post return</th><th style="text-align:right;padding:7px">Avg post vol.</th></tr></thead><tbody>'+cats.map(x=>'<tr><td style="padding:7px">'+x.name+'</td><td style="padding:7px;text-align:right">'+x.n+'</td><td style="padding:7px;text-align:right">'+x.event.toFixed(2)+'%</td><td style="padding:7px;text-align:right">'+x.post.toFixed(2)+'%</td><td style="padding:7px;text-align:right">'+x.vol.toFixed(2)+'%</td></tr>').join("")+'</tbody></table>'+(skipped.length?'<p class="muted">Skipped: '+skipped.map(x=>x.date+" ("+x.reason+")").join("; ")+'</p>':"");
   $("eirNote").textContent="Market: "+names[key]+". Data: "+data[0].date.slice(0,10)+" to "+data[data.length-1].date.slice(0,10)+". Event date is matched to the first available trading session on or after the supplied date. Pre window: "+pre+" sessions; post window: "+post+" sessions. Returns are close-to-close, and post return is measured from the previous close before event session through the post-window close. Observational only; not causal or predictive.";
   result={market:names[key],pre,post,rows,cats,skipped};
  }catch(e){$("eirSummary").textContent=e.message||String(e);$("eirRows").innerHTML="";result=null}
 }
 $("eirRun").addEventListener("click",run);
 $("eirCsv").addEventListener("click",()=>{if(!result)run();if(!result)return;const rows=[["Market","Event date","Matched trading date","Category","Event name","Pre return pct","Event-day return pct","Post-window return pct","Pre annualized vol pct","Post annualized vol pct"],...result.rows.map(x=>[result.market,x.date,x.matchedDate,x.category,x.name,x.preRet.toFixed(4),x.eventDay.toFixed(4),x.postRet.toFixed(4),x.preVol.toFixed(4),x.postVol.toFixed(4)]),[],["Skipped event date","Category","Event name","Reason"],...result.skipped.map(x=>[x.date,x.category,x.name,x.reason])];const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="historical-news-economic-event-study.csv";a.click();URL.revokeObjectURL(url)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initEventImpactResearch,2500));else setTimeout(initEventImpactResearch,2500);
})();
(function(){
function initEventControlStudy(){
 if(document.getElementById("eventControlStudy"))return;
 const anchor=document.getElementById("eventImpactResearch");if(!anchor)return;
 const p=document.createElement("section");p.id="eventControlStudy";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Event vs Non-Event Control Study</h2><p class="muted" style="margin:0 0 12px">Compares post-event windows with non-event windows from the same historical market series. This is a descriptive control, not causal attribution.</p><button type="button" id="ecsRun">Run Event / Control Comparison</button><div id="ecsResult" class="muted" aria-live="polite" style="margin-top:12px">Uses the event dates and settings entered in the Event Impact Research panel above.</div><p id="ecsNote" class="muted" style="margin-top:10px">Overlapping event windows are excluded from the control sample. Non-event windows are selected deterministically for reproducibility.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);
 $("ecsRun").addEventListener("click",()=>{
  try{
   if(typeof dashboardMarketData==="undefined"||!dashboardMarketData)throw new Error("Historical market data not loaded.");
   const key=$("eirMarket")?.value||"gold_futures",raw=dashboardMarketData[key]?.candles;if(!Array.isArray(raw))throw new Error("Selected market data unavailable.");
   const data=raw.map(x=>({date:String(x.date||"").slice(0,10),close:Number(x.close)})).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));
   const pre=Math.max(1,Math.min(60,Math.floor(+$("eirPre")?.value||5))),post=Math.max(1,Math.min(60,Math.floor(+$("eirPost")?.value||5)));
   const events=($("eirEvents")?.value||"").split(/\r?\n/).map(x=>x.split(",")[0].trim()).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x));
   if(!events.length)throw new Error("Pehle event dates enter karein.");
   const ret=data.map((x,i)=>i?x.close/data[i-1].close-1:0),idx=events.map(d=>data.findIndex(x=>x.date>=d)).filter(i=>i>=pre&&i>=0&&i+post<data.length);
   const unique=[...new Set(idx)].sort((a,b)=>a-b);if(!unique.length)throw new Error("No valid event windows in selected history.");
   const eventWindows=unique.map(i=>({i,from:i,to:i+post})),eventMask=new Set();eventWindows.forEach(w=>{for(let j=w.from;j<=w.to;j++)eventMask.add(j)});
   const control=[];for(let i=pre;i+post<data.length;i++){let overlap=false;for(let j=i;j<=i+post;j++)if(eventMask.has(j)){overlap=true;break}if(!overlap)control.push(i)}
   const chosen=[];const target=Math.min(control.length,Math.max(eventWindows.length*20,100));let state=20261208;const rand=()=>{state=(1664525*state+1013904223)>>>0;return state/4294967296};
   const pool=control.slice();while(chosen.length<target&&pool.length){const k=Math.floor(rand()*pool.length);chosen.push(pool.splice(k,1)[0])}
   const summarize=arr=>{const daily=arr.flatMap(i=>ret.slice(i,i+post+1)),means=arr.map(i=>data[i+post].close/data[i-1].close-1),vols=arr.map(i=>{const a=ret.slice(i,i+post+1),m=a.reduce((s,x)=>s+x,0)/a.length;return Math.sqrt(a.reduce((s,x)=>s+(x-m)**2,0)/Math.max(1,a.length-1))*Math.sqrt(252)*100});const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;return {n:arr.length,ret:avg(means)*100,vol:avg(vols),positive:means.filter(x=>x>0).length/Math.max(1,means.length)*100,returns:means}};
   const e=summarize(unique),c=summarize(chosen);const diff=e.ret-c.ret,vd=e.vol-c.vol;
   $("ecsResult").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['Event windows',e.n],['Control windows',c.n],['Event avg post return',e.ret.toFixed(2)+'%'],['Control avg return',c.ret.toFixed(2)+'%'],['Return difference',diff.toFixed(2)+' pp'],['Event / control post vol',e.vol.toFixed(2)+'% / '+c.vol.toFixed(2)+'%'],['Positive event windows',e.positive.toFixed(1)+'%'],['Positive control windows',c.positive.toFixed(1)+'%']].map(x=>'<div class="card"><small>'+x[0]+'</small><h3 style="font-size:1.05rem">'+x[1]+'</h3></div>').join("")+'</div><p><b>'+ (diff>0?"Event sample outperformed":diff<0?"Event sample underperformed":"Event and control returns were similar")+' the selected non-event sample in this historical window.</b></p>';
   $("ecsNote").textContent="Control windows: "+c.n+"; event windows: "+e.n+". Event windows overlapping any supplied event window were excluded from controls. Control windows are sampled without replacement using fixed seed 20261208. Difference is descriptive only; event selection, confounders, sample size and overlapping market regimes limit inference.";
  }catch(e){$("ecsResult").textContent=e.message||String(e)}
 });
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initEventControlStudy,2800));else setTimeout(initEventControlStudy,2800);
})();
(function(){
function enhanceEventImport(){
 const box=document.getElementById("eventImpactResearch");if(!box||document.getElementById("eirFile"))return;
 const area=document.getElementById("eirEvents");if(!area)return;
 const wrap=document.createElement("div");wrap.style.cssText="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin:10px 0";
 wrap.innerHTML='<label style="display:inline-flex;gap:8px;align-items:center">Import events CSV <input id="eirFile" type="file" accept=".csv,text/csv"></label><button type="button" class="secondary" id="eirTemplate">Download CSV Template</button><span id="eirImportStatus" class="muted" aria-live="polite"></span>';
 area.insertAdjacentElement("afterend",wrap);
 document.getElementById("eirFile").addEventListener("change",e=>{
  const file=e.target.files&&e.target.files[0];if(!file)return;
  const reader=new FileReader();reader.onload=()=>{
   try{
    const lines=String(reader.result||"").replace(/^\uFEFF/,"").split(/\r?\n/).filter(x=>x.trim());
    const parsed=lines.slice(1).map(line=>{const cols=[];let cur="",quoted=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'&&line[i+1]==='"'&&quoted){cur+='"';i++}else if(ch==='"')quoted=!quoted;else if(ch===","&&!quoted){cols.push(cur.trim());cur=""}else cur+=ch}cols.push(cur.trim());return cols}).filter(c=>/^\d{4}-\d{2}-\d{2}$/.test((c[0]||"").trim()));
    if(!parsed.length)throw new Error("CSV mein valid YYYY-MM-DD event dates nahi mile.");
    const normalized=parsed.map(c=>[(c[0]||"").trim(),(c[1]||"Unclassified").trim(),c.slice(2).join(",").trim()||"Event"].join(","));
    const existing=area.value.trim();area.value=(existing?existing+"\n":"")+normalized.join("\n");
    document.getElementById("eirImportStatus").textContent=parsed.length+" event rows imported. Analyze button dabakar study run karein.";
   }catch(err){document.getElementById("eirImportStatus").textContent=err.message||String(err)}
  };reader.onerror=()=>document.getElementById("eirImportStatus").textContent="CSV file read nahi ho payi.";reader.readAsText(file);
 });
 document.getElementById("eirTemplate").addEventListener("click",()=>{
  const csv="date,category,event_name\r\n2024-09-18,Central Bank,Fed rate decision\r\n2025-02-07,Inflation,US CPI release\r\n";
  const url=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="event-calendar-template.csv";a.click();URL.revokeObjectURL(url);
 });
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(enhanceEventImport,3100));else setTimeout(enhanceEventImport,3100);
})();
(function(){
function initNewsSentimentResearch(){
 if(document.getElementById("newsSentimentResearch"))return;
 const anchor=document.getElementById("eventControlStudy")||document.getElementById("eventImpactResearch");if(!anchor)return;
 const p=document.createElement("section");p.id="newsSentimentResearch";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">News Sentiment · Historical Signal Research</h2><p class="muted" style="margin:0 0 12px">Import dated headlines and measure how a transparent keyword sentiment score relates to subsequent market returns. This is not a live news feed, an LLM opinion, or a trading recommendation.</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px"><label>Market<select id="nsrMarket" style="width:100%"><option value="gold_futures">Gold Futures</option><option value="silver">Silver</option><option value="crude_oil">Crude Oil</option><option value="nifty50">NIFTY 50</option><option value="bitcoin">Bitcoin</option></select></label><label>Forward horizon (sessions)<select id="nsrHorizon" style="width:100%"><option value="1">1 session</option><option value="3">3 sessions</option><option value="5" selected>5 sessions</option></select></label></div><label style="display:block;margin-top:12px">Headlines — one per line: YYYY-MM-DD,headline<textarea id="nsrHeadlines" rows="6" style="width:100%;box-sizing:border-box" placeholder="2025-01-15,Gold rises as inflation cools and dollar weakens&#10;2025-02-03,Oil falls amid demand concerns and oversupply"></textarea></label><div style="display:flex;gap:10px;flex-wrap:wrap;margin:12px 0"><label>Import headlines CSV <input type="file" id="nsrFile" accept=".csv,text/csv"></label><button type="button" class="secondary" id="nsrTemplate">Download CSV Template</button><button type="button" id="nsrRun">Analyze Sentiment Signals</button><button type="button" class="secondary" id="nsrCsv">Export Research CSV</button></div><div id="nsrSummary" class="muted" aria-live="polite">Add dated headlines to begin.</div><div id="nsrRows" style="overflow:auto;margin-top:12px"></div><p id="nsrNote" class="muted" style="margin-top:12px">Keyword lexicon is deliberately simple and English-focused. Ambiguous headlines, negation and context can be misclassified. Results are observational and do not establish predictive power.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let result=null;
 const positive=["rise","rises","rising","gain","gains","surge","surges","surged","bullish","beat","beats","growth","strong","stronger","upgrade","upgraded","record","inflow","inflows","support","eases","easing","cooling","cuts","cut","approval","optimism","recovery","rebound","rally","rallies","higher","positive","profit","profits"];
 const negative=["fall","falls","falling","drop","drops","dropped","decline","declines","declining","bearish","miss","misses","weak","weaker","downgrade","downgraded","crash","outflow","outflows","risk","fear","war","conflict","attack","sanction","sanctions","inflation","hawkish","tightening","higher rates","loss","losses","lower","negative","recession","default","selloff","sell-off"];
 function scoreHeadline(h){const words=h.toLowerCase().replace(/[^a-z\s-]/g," ").split(/\s+/).filter(Boolean);let pos=0,neg=0;positive.forEach(w=>{if(w.includes(" "))return;pos+=words.filter(x=>x===w).length});negative.forEach(w=>{if(w.includes(" "))return;neg+=words.filter(x=>x===w).length});if(h.toLowerCase().includes("higher rates"))neg++;const raw=pos-neg;return {score:raw===0?0:raw>0?1:-1,label:raw>0?"Positive":raw<0?"Negative":"Neutral",pos,neg}}
 function parseLines(){return $("nsrHeadlines").value.split(/\r?\n/).map(line=>{const i=line.indexOf(",");if(i<0)return null;return {date:line.slice(0,i).trim(),headline:line.slice(i+1).trim()}}).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.headline)}
 function run(){
  try{
   if(typeof dashboardMarketData==="undefined"||!dashboardMarketData)throw new Error("Historical market data not loaded.");
   const key=$("nsrMarket").value,raw=dashboardMarketData[key]?.candles;if(!Array.isArray(raw))throw new Error("Selected market history unavailable.");
   const data=raw.map(x=>({date:String(x.date||"").slice(0,10),close:Number(x.close)})).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));
   const horizon=+$("nsrHorizon").value,headlines=parseLines();if(!headlines.length)throw new Error("Valid headline rows add karein: YYYY-MM-DD,headline");
   const rows=[],skipped=[];
   headlines.forEach(h=>{const i=data.findIndex(x=>x.date>=h.date);if(i<0||i+horizon>=data.length){skipped.push({...h,reason:"No forward market history"});return}const s=scoreHeadline(h.headline);const base=data[Math.max(0,i-1)].close,forward=(data[i+horizon].close/base-1)*100;rows.push({...h,matchedDate:data[i].date,horizon,forward,...s})});
   if(!rows.length)throw new Error("Headlines could not be matched to available historical data.");
   const groups=["Positive","Neutral","Negative"].map(label=>{const a=rows.filter(x=>x.label===label);const mean=a.length?a.reduce((s,x)=>s+x.forward,0)/a.length:0;const hit=a.length?a.filter(x=>label==="Positive"?x.forward>0:label==="Negative"?x.forward<0:Math.abs(x.forward)<0.25).length/a.length*100:0;return {label,n:a.length,mean,hit}});
   const avg=rows.reduce((s,x)=>s+x.forward,0)/rows.length,positiveShare=rows.filter(x=>x.label==="Positive").length/rows.length*100;
   const supported=rows.length>=30&&groups.filter(x=>x.label!=="Neutral"&&x.n>=10).length===2;
   const conf=supported?"Sample threshold met — still requires independent validation":rows.length>=10?"Preliminary / low sample support":"Very low sample support";
   $("nsrSummary").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['Headlines matched',rows.length],['Positive sentiment',positiveShare.toFixed(1)+'%'],['Average forward return',avg.toFixed(2)+'%'],['Horizon',horizon+' sessions'],['Sample support',conf]].map(x=>'<div class="card"><small>'+x[0]+'</small><h3 style="font-size:1rem">'+x[1]+'</h3></div>').join("")+'</div><p><b>Sentiment confidence is not a probability:</b> this module reports sample size and historical directional hit rate only.</p>';
   $("nsrRows").innerHTML='<table style="width:100%;border-collapse:collapse;min-width:740px"><thead><tr><th style="text-align:left;padding:7px">Headline</th><th style="text-align:left;padding:7px">Date</th><th style="text-align:left;padding:7px">Sentiment</th><th style="text-align:right;padding:7px">Score</th><th style="text-align:right;padding:7px">Forward return</th></tr></thead><tbody>'+rows.map(x=>'<tr><td style="padding:7px">'+x.headline.replace(/</g,"&lt;")+'</td><td style="padding:7px">'+x.matchedDate+'</td><td style="padding:7px">'+x.label+'</td><td style="padding:7px;text-align:right">'+x.score+'</td><td style="padding:7px;text-align:right">'+x.forward.toFixed(2)+'%</td></tr>').join("")+'</tbody></table><h3 style="margin-top:14px">Sentiment bucket comparison</h3><table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:7px">Bucket</th><th style="text-align:right;padding:7px">Samples</th><th style="text-align:right;padding:7px">Avg forward return</th><th style="text-align:right;padding:7px">Directional hit rate</th></tr></thead><tbody>'+groups.map(x=>'<tr><td style="padding:7px">'+x.label+'</td><td style="padding:7px;text-align:right">'+x.n+'</td><td style="padding:7px;text-align:right">'+x.mean.toFixed(2)+'%</td><td style="padding:7px;text-align:right">'+x.hit.toFixed(1)+'%</td></tr>').join("")+'</tbody></table>'+(skipped.length?'<p class="muted">Skipped headlines: '+skipped.length+'</p>':"");
   $("nsrNote").textContent="Market: "+key+"; data range "+data[0].date+" to "+data[data.length-1].date+". Date maps to first trading session on or after headline date. Forward return measured from previous close before matched session to close after "+horizon+" sessions. Lexicon score: positive / negative keyword count difference, collapsed to -1/0/+1. This is not a calibrated AI model, does not ingest live news, and does not prove causality or profitability.";
   result={key,horizon,rows,groups,skipped};
  }catch(e){$("nsrSummary").textContent=e.message||String(e);$("nsrRows").innerHTML="";result=null}
 }
 $("nsrRun").addEventListener("click",run);
 $("nsrTemplate").addEventListener("click",()=>{const csv="date,headline\r\n2025-01-15,Gold rises as inflation cools and dollar weakens\r\n2025-02-03,Oil falls amid demand concerns and oversupply\r\n";const u=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=u;a.download="news-headlines-template.csv";a.click();URL.revokeObjectURL(u)});
 $("nsrFile").addEventListener("change",e=>{const file=e.target.files&&e.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{const lines=String(reader.result||"").replace(/^\uFEFF/,"").split(/\r?\n/).filter(x=>x.trim());const parsed=lines.slice(1).map(line=>{const i=line.indexOf(",");return i<0?null:[line.slice(0,i).replace(/^"|"$/g,"").trim(),line.slice(i+1).replace(/^"|"$/g,"").trim()] }).filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x[0])&&x[1]);if(!parsed.length){$("nsrNote").textContent="CSV mein valid date,headline rows nahi mile.";return}$("nsrHeadlines").value=($("nsrHeadlines").value.trim()?$("nsrHeadlines").value.trim()+"\n":"")+parsed.map(x=>x.join(",")).join("\n");$("nsrNote").textContent=parsed.length+" headline rows imported. Run Analyze Sentiment Signals.";};reader.readAsText(file)});
 $("nsrCsv").addEventListener("click",()=>{if(!result)run();if(!result)return;const rows=[["Market","Headline date","Matched date","Headline","Sentiment","Lexicon score","Positive keywords","Negative keywords","Forward horizon sessions","Forward return pct"],...result.rows.map(x=>[result.key,x.date,x.matchedDate,x.headline,x.label,x.score,x.pos,x.neg,x.horizon,x.forward.toFixed(4)])];const csv=rows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const u=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=u;a.download="news-sentiment-signal-research.csv";a.click();URL.revokeObjectURL(u)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initNewsSentimentResearch,3300));else setTimeout(initNewsSentimentResearch,3300);
})();

(function(){
function initSentimentOOSAudit(){
 if(document.getElementById("sentimentOOSAudit"))return;
 const anchor=document.getElementById("newsSentimentResearch");if(!anchor)return;
 const p=document.createElement("section");p.id="sentimentOOSAudit";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Sentiment Strategy · Chronological OOS Audit</h2><p class="muted">Uses the dated headlines above and a strict chronological train/test split. The training period selects which sentiment directions qualify; only later observations are scored out of sample. No parameter tuning on the test segment.</p><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end"><label>Training share (%)<input id="soaTrain" type="number" min="50" max="85" step="5" value="70"></label><button type="button" id="soaRun">Run OOS Audit</button><button type="button" class="secondary" id="soaExport">Export OOS CSV</button></div><div id="soaSummary" class="muted" style="margin-top:12px">Add headlines in the News Sentiment panel above, then run the audit.</div><div id="soaTable" style="overflow:auto;margin-top:12px"></div><p class="muted" style="margin-top:10px">Research guardrails: headlines are mapped to the first market session on or after their date; forward returns begin from the prior close. Duplicate headlines mapped to the same session are collapsed to one session-level average score. A minimum of 10 training observations and 10 test observations is required before reporting strategy metrics. This is an exploratory audit, not proof of predictive edge.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let audit=null;
 function parse(){const area=document.getElementById("nsrHeadlines");if(!area)throw Error("News Sentiment panel not found.");const hs=area.value.split(/\r?\n/).map(line=>{const i=line.indexOf(",");return i<0?null:{date:line.slice(0,i).trim(),headline:line.slice(i+1).trim()}}).filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.headline);if(!hs.length)throw Error("Dated headlines add karein in the panel above.");return hs}
 function sentiment(s){const t=s.toLowerCase();const pos=["rise","rises","gain","gains","surge","bullish","strong","growth","rebound","rally","higher","easing","cooling","beat","upgrade","inflow"];const neg=["fall","falls","drop","drops","decline","bearish","weak","crash","risk","fear","war","conflict","sanction","inflation","hawkish","loss","lower","recession","default","selloff"];let n=0;pos.forEach(w=>{n+=(t.match(new RegExp("\\b"+w+"\\b","g"))||[]).length});neg.forEach(w=>{n-=(t.match(new RegExp("\\b"+w+"\\b","g"))||[]).length});return Math.sign(n)}
 function run(){try{
  const key=document.getElementById("nsrMarket")?.value||"gold_futures",horizon=+(document.getElementById("nsrHorizon")?.value||5),share=+ $("soaTrain").value;
  if(!(share>=50&&share<=85))throw Error("Training share 50–85% ke beech rakhein.");
  const candles=dashboardMarketData?.[key]?.candles;if(!Array.isArray(candles))throw Error("Selected market historical data unavailable.");
  const prices=candles.map(x=>({date:String(x.date||"").slice(0,10),close:+x.close})).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.close>0&&Number.isFinite(x.close)).sort((a,b)=>a.date.localeCompare(b.date));
  const mapped=[];parse().forEach(h=>{const i=prices.findIndex(x=>x.date>=h.date);if(i>0&&i+horizon<prices.length)mapped.push({date:h.date,session:prices[i].date,score:sentiment(h.headline),headline:h.headline,ret:(prices[i+horizon].close/prices[i-1].close-1)*100})});
  const bySession=new Map();mapped.forEach(x=>{const a=bySession.get(x.session)||{session:x.session,score:0,ret:0,n:0,headlines:[]};a.score+=x.score;a.ret+=x.ret;a.n++;a.headlines.push(x.headline);bySession.set(x.session,a)});
  const rows=[...bySession.values()].map(x=>({...x,score:Math.sign(x.score),ret:x.ret/x.n})).sort((a,b)=>a.session.localeCompare(b.session));
  if(rows.length<20)throw Error("Sirf "+rows.length+" unique matched sessions. Train aur test ke liye kam-se-kam 20 chahiye.");
  const cut=Math.floor(rows.length*share/100),train=rows.slice(0,cut),test=rows.slice(cut);
  if(train.length<10||test.length<10)throw Error("Train aur test dono mein kam-se-kam 10 unique sessions chahiye.");
  const avg=(a,fn)=>{const b=a.filter(fn);return b.length?b.reduce((s,x)=>s+x.ret,0)/b.length:0};
  const posTrain=train.filter(x=>x.score>0),negTrain=train.filter(x=>x.score<0);
  const posMean=posTrain.length?posTrain.reduce((s,x)=>s+x.ret,0)/posTrain.length:null,negMean=negTrain.length?negTrain.reduce((s,x)=>s+x.ret,0)/negTrain.length:null;
  const usePos=posMean!==null&&posMean>0,useNeg=negMean!==null&&negMean<0;
  const trades=test.filter(x=>(x.score>0&&usePos)||(x.score<0&&useNeg)).map(x=>({...x,side:x.score>0?"Long":"Short",signed:x.ret*x.score}));
  const hit=trades.length?trades.filter(x=>x.signed>0).length/trades.length*100:0;
  const mean=trades.length?trades.reduce((s,x)=>s+x.signed,0)/trades.length:0;
  const compounded=trades.reduce((v,x)=>v*(1+x.signed/100),1)-1;
  const baseline=test.reduce((s,x)=>s+x.ret,0)/test.length;
  const enough=trades.length>=10;
  $("soaSummary").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['Unique matched sessions',rows.length],['Train / test',train.length+" / "+test.length],['OOS signals',trades.length],['OOS directional hit',enough?hit.toFixed(1)+"%":"Insufficient sample"],['Avg OOS signed return',enough?mean.toFixed(3)+"%":"Insufficient sample"],['Compounded OOS return',enough?(compounded*100).toFixed(2)+"%":"Insufficient sample"],['Test market baseline',baseline.toFixed(3)+"%"]].map(x=>'<div class="card"><small>'+x[0]+'</small><h3 style="font-size:1rem">'+x[1]+'</h3></div>').join("")+'</div><p><b>Training rule:</b> positive sentiment is enabled only if its training average forward return is positive; negative sentiment only if its training average is negative. '+(enough?"OOS sample threshold met, but statistical significance and costs still need separate testing.":"Fewer than 10 qualifying OOS signals: do not interpret the return metrics as evidence of an edge.")+'</p>';
  $("soaTable").innerHTML='<table style="width:100%;border-collapse:collapse;min-width:650px"><thead><tr><th style="text-align:left;padding:7px">OOS session</th><th style="text-align:left;padding:7px">Signal</th><th style="text-align:right;padding:7px">Headlines</th><th style="text-align:right;padding:7px">Raw return</th><th style="text-align:right;padding:7px">Signed return</th></tr></thead><tbody>'+test.map(x=>{const side=(x.score>0&&usePos)?"Long":(x.score<0&&useNeg)?"Short":"No trade";return '<tr><td style="padding:7px">'+x.session+'</td><td style="padding:7px">'+side+'</td><td style="padding:7px;text-align:right">'+x.n+'</td><td style="padding:7px;text-align:right">'+x.ret.toFixed(3)+'%</td><td style="padding:7px;text-align:right">'+(side==="No trade"?"—":(x.ret*x.score).toFixed(3)+"%")+'</td></tr>'}).join("")+'</tbody></table>';
  audit={key,horizon,share,train,test,trades,usePos,useNeg,posMean,negMean,hit,mean,compounded,baseline};
 }catch(e){$("soaSummary").textContent=e.message||String(e);$("soaTable").innerHTML="";audit=null}}
 $("soaRun").addEventListener("click",run);
 $("soaExport").addEventListener("click",()=>{if(!audit)run();if(!audit)return;const a=audit,lines=[["market","horizon","train_share","session","split","sentiment_score","headline_count","raw_return_pct","strategy_side","signed_return_pct"]];a.test.forEach(x=>{const side=x.score>0&&a.usePos?"Long":x.score<0&&a.useNeg?"Short":"No trade";lines.push([a.key,a.horizon,a.share,x.session,"OOS",x.score,x.n,x.ret.toFixed(5),side,side==="No trade"?"":(x.ret*x.score).toFixed(5)])});const csv=lines.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const u=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a");link.href=u;link.download="sentiment-chronological-oos-audit.csv";link.click();URL.revokeObjectURL(u)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initSentimentOOSAudit,3600));else setTimeout(initSentimentOOSAudit,3600);
})();


(function(){
function initSentimentStats(){
 if(document.getElementById("sentimentStatsAudit"))return;
 const anchor=document.getElementById("sentimentOOSAudit");if(!anchor)return;
 const p=document.createElement("section");p.id="sentimentStatsAudit";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Sentiment · Statistical Significance & Cost Stress</h2><p class="muted">Checks whether the chronological OOS sentiment association is stronger than shuffled labels and whether simple transaction-cost assumptions erase the observed edge.</p><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end"><label>Cost per side (bps)<input id="ssaCost" type="number" min="0" max="100" step="1" value="5"></label><label>Permutation runs<select id="ssaRuns"><option>500</option><option selected>1000</option><option>2000</option></select></label><button id="ssaRun" type="button">Run Statistical Audit</button><button id="ssaExport" type="button" class="secondary">Export Cost Stress CSV</button></div><div id="ssaSummary" class="muted" style="margin-top:12px">Run the chronological OOS audit above first, then run this test.</div><div id="ssaTable" style="overflow:auto;margin-top:12px"></div><p class="muted">Permutation test is exploratory and assumes exchangeability of session labels; serial dependence, overlapping forward-return windows, event clustering and data snooping can invalidate naive p-values. Costs are a simplified percentage of price per side, not broker-specific execution costs. No result guarantees future performance.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let rowsOut=null;
 function score(s){const t=s.toLowerCase();const pos=["rise","rises","gain","gains","surge","bullish","strong","growth","rebound","rally","higher","easing","cooling","beat","upgrade","inflow"];const neg=["fall","falls","drop","drops","decline","bearish","weak","crash","risk","fear","war","conflict","sanction","inflation","hawkish","loss","lower","recession","default","selloff"];let v=0;pos.forEach(w=>v+=(t.match(new RegExp("\\b"+w+"\\b","g"))||[]).length);neg.forEach(w=>v-=(t.match(new RegExp("\\b"+w+"\\b","g"))||[]).length);return Math.sign(v)}
 function headlineRows(){const text=document.getElementById("nsrHeadlines")?.value||"";return text.split(/\r?\n/).map(line=>{const i=line.indexOf(",");return i<0?null:{date:line.slice(0,i).trim(),headline:line.slice(i+1).trim()}}).filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.headline)}
 function run(){try{
  const key=document.getElementById("nsrMarket")?.value||"gold_futures",h=+(document.getElementById("nsrHorizon")?.value||5),share=+(document.getElementById("soaTrain")?.value||70),cost=+$("ssaCost").value,runs=+$("ssaRuns").value;
  if(!(cost>=0&&cost<=100))throw Error("Cost 0–100 bps per side ke beech hona chahiye.");
  const candles=dashboardMarketData?.[key]?.candles;if(!Array.isArray(candles))throw Error("Historical market data unavailable.");
  const px=candles.map(x=>({date:String(x.date||"").slice(0,10),close:+x.close})).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.close>0&&Number.isFinite(x.close)).sort((a,b)=>a.date.localeCompare(b.date));
  const grouped=new Map();headlineRows().forEach(x=>{const i=px.findIndex(y=>y.date>=x.date);if(i<=0||i+h>=px.length)return;const session=px[i].date,a=grouped.get(session)||{session,score:0,ret:0,n:0};a.score+=score(x.headline);a.ret+=(px[i+h].close/px[i-1].close-1)*100;a.n++;grouped.set(session,a)});
  const all=[...grouped.values()].map(x=>({...x,score:Math.sign(x.score),ret:x.ret/x.n})).sort((a,b)=>a.session.localeCompare(b.session));
  if(all.length<20)throw Error("At least 20 unique matched sessions required.");
  const cut=Math.floor(all.length*share/100),train=all.slice(0,cut),test=all.slice(cut);if(train.length<10||test.length<10)throw Error("Train/test minimum 10 sessions each required.");
  const mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;
  const pm=train.filter(x=>x.score>0),nm=train.filter(x=>x.score<0),useP=pm.length>=3&&mean(pm.map(x=>x.ret))>0,useN=nm.length>=3&&mean(nm.map(x=>x.ret))<0;
  const eligible=test.filter(x=>(x.score>0&&useP)||(x.score<0&&useN)).map(x=>({...x,signed:x.ret*x.score}));
  if(eligible.length<10)throw Error("OOS mein 10 se kam qualifying signals. Statistical test meaningful nahi hoga.");
  const observed=mean(eligible.map(x=>x.signed)),bps=cost/100,net=observed-2*bps;
  let seed=20261208;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
  let exceed=0;const scores=eligible.map(x=>x.score),rets=eligible.map(x=>x.ret);
  for(let k=0;k<runs;k++){const shuffled=scores.slice();for(let i=shuffled.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]]}const m=mean(shuffled.map((s,i)=>rets[i]*s));if(m>=observed-1e-12)exceed++}
  const pval=(exceed+1)/(runs+1);
  const scenarios=[0,5,10,20,30].map(c=>{const n=observed-2*(c/100);return {cost:c,avg:n,comp:eligible.reduce((v,x)=>v*(1+(x.signed-2*(c/100))/100),1)-1}});
  $("ssaSummary").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['OOS signals',eligible.length],['Gross avg signed return',observed.toFixed(4)+'%'],['Net avg at selected cost',net.toFixed(4)+'%'],['Permutation p-value',pval.toFixed(4)],['Shuffled tests',runs],['Training direction','Long '+(useP?'ON':'OFF')+' / Short '+(useN?'ON':'OFF')]].map(x=>'<div class="card"><small>'+x[0]+'</small><h3 style="font-size:1rem">'+x[1]+'</h3></div>').join("")+'</div><p>'+(pval<=0.05?"Exploratory permutation result is below 0.05; this is not proof of predictive edge.":"No strong evidence against the shuffled-label null at the 0.05 threshold.")+' Selected cost '+cost+' bps per side; round-trip simplified cost '+(2*cost)+' bps.</p>';
  $("ssaTable").innerHTML='<table style="width:100%;border-collapse:collapse"><thead><tr><th style="text-align:left;padding:7px">Cost / side</th><th style="text-align:right;padding:7px">Avg net / signal</th><th style="text-align:right;padding:7px">Compounded net return</th></tr></thead><tbody>'+scenarios.map(x=>'<tr><td style="padding:7px">'+x.cost+' bps</td><td style="padding:7px;text-align:right">'+x.avg.toFixed(4)+'%</td><td style="padding:7px;text-align:right">'+(x.comp*100).toFixed(2)+'%</td></tr>').join("")+'</tbody></table>';
  rowsOut={key,h,share,cost,runs,eligible,observed,pval,scenarios};
 }catch(e){$("ssaSummary").textContent=e.message||String(e);$("ssaTable").innerHTML="";rowsOut=null}}
 $("ssaRun").addEventListener("click",run);
 $("ssaExport").addEventListener("click",()=>{if(!rowsOut)run();if(!rowsOut)return;const a=rowsOut,lines=[["market","horizon","training_share","cost_per_side_bps","permutation_runs","permutation_p_value","session","raw_forward_return_pct","signal","gross_signed_return_pct"],...a.eligible.map(x=>[a.key,a.h,a.share,a.cost,a.runs,a.pval.toFixed(5),x.session,x.ret.toFixed(5),x.score>0?"Long":"Short",x.signed.toFixed(5)])];const csv=lines.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const u=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a");link.href=u;link.download="sentiment-significance-cost-audit.csv";link.click();URL.revokeObjectURL(u)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initSentimentStats,3900));else setTimeout(initSentimentStats,3900);
})();


(function(){
function initJointSignalResearch(){
 if(document.getElementById("jointSignalResearch"))return;
 const anchor=document.getElementById("sentimentStatsAudit");if(!anchor)return;
 const p=document.createElement("section");p.id="jointSignalResearch";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Joint News · Price · Volatility Research Engine</h2><p class="muted">Combines imported headline sentiment with historical trend and volatility filters. A chronological training segment selects filter thresholds; later sessions are evaluated out of sample. Research only — no live news feed or broker execution.</p><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end"><label>Minimum trend strength (%)<input id="jsrTrend" type="number" min="0" max="10" step=".1" value=".2"></label><label>Maximum annualized volatility (%)<input id="jsrVol" type="number" min="1" max="200" step="1" value="60"></label><label>Forward horizon<select id="jsrHorizon"><option value="1">1 session</option><option value="3">3 sessions</option><option value="5" selected>5 sessions</option></select></label><button type="button" id="jsrRun">Run Joint OOS Research</button><button type="button" class="secondary" id="jsrExport">Export Joint Research CSV</button></div><div id="jsrSummary" class="muted" style="margin-top:12px">Import headlines in the News Sentiment panel above to start.</div><div id="jsrRows" style="overflow:auto;margin-top:12px"></div><p class="muted">Trend = prior 5-session close return; volatility = annualized standard deviation of prior 20 daily returns. The headline is matched to the first market session on or after its date. Multiple headlines on a session are averaged. Thresholds are user-specified, not optimized on the test set. Overlapping forward returns are not independent; costs, slippage and survivorship/data quality remain important limitations.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let out=null;
 const positive=["rise","rises","gain","gains","surge","bullish","strong","growth","rebound","rally","higher","easing","cooling","beat","upgrade","inflow"],negative=["fall","falls","drop","drops","decline","bearish","weak","crash","risk","fear","war","conflict","sanction","inflation","hawkish","loss","lower","recession","default","selloff"];
 function sent(s){const t=s.toLowerCase();let n=0;positive.forEach(w=>n+=(t.match(new RegExp("\\b"+w+"\\b","g"))||[]).length);negative.forEach(w=>n-=(t.match(new RegExp("\\b"+w+"\\b","g"))||[]).length);return Math.sign(n)}
 function run(){try{
  const key=document.getElementById("nsrMarket")?.value||"gold_futures",h=+$("jsrHorizon").value,trendMin=+$("jsrTrend").value,volMax=+$("jsrVol").value,share=+(document.getElementById("soaTrain")?.value||70);
  if(!(trendMin>=0&&trendMin<=10&&volMax>=1&&volMax<=200))throw Error("Trend/volatility threshold valid range mein rakhein.");
  const candles=dashboardMarketData?.[key]?.candles;if(!Array.isArray(candles))throw Error("Selected market history unavailable.");
  const px=candles.map(x=>({date:String(x.date||"").slice(0,10),close:+x.close})).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isFinite(x.close)&&x.close>0).sort((a,b)=>a.date.localeCompare(b.date));
  if(px.length<30)throw Error("At least 30 historical candles required.");
  const raw=(document.getElementById("nsrHeadlines")?.value||"").split(/\r?\n/).map(line=>{const i=line.indexOf(",");return i<0?null:{date:line.slice(0,i).trim(),headline:line.slice(i+1).trim()}}).filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.headline);
  if(!raw.length)throw Error("Dated headlines add karein in News Sentiment panel.");
  const map=new Map();
  raw.forEach(x=>{const i=px.findIndex(y=>y.date>=x.date);if(i<21||i+h>=px.length)return;const session=px[i].date,base=px[i-1].close,trend=(base/px[i-6].close-1)*100;const rets=[];for(let j=i-20;j<i;j++)rets.push(px[j].close/px[j-1].close-1);const mu=rets.reduce((a,b)=>a+b,0)/rets.length;const variance=rets.reduce((a,b)=>a+(b-mu)**2,0)/(rets.length-1);const vol=Math.sqrt(variance*252)*100;const forward=(px[i+h].close/base-1)*100;const a=map.get(session)||{session,score:0,trend,vol,forward:0,n:0};a.score+=sent(x.headline);a.forward+=forward;a.n++;map.set(session,a)});
  const rows=[...map.values()].map(x=>({...x,score:Math.sign(x.score),forward:x.forward/x.n})).sort((a,b)=>a.session.localeCompare(b.session));
  if(rows.length<20)throw Error("Unique matched sessions "+rows.length+"; at least 20 required.");
  const cut=Math.floor(rows.length*share/100),train=rows.slice(0,cut),test=rows.slice(cut);if(train.length<10||test.length<10)throw Error("Train/test minimum 10 sessions each required.");
  const eligible=train.filter(x=>x.score!==0&&Math.abs(x.trend)>=trendMin&&x.vol<=volMax);
  const long=eligible.filter(x=>x.score>0),short=eligible.filter(x=>x.score<0),avg=a=>a.length?a.reduce((s,x)=>s+x.forward*x.score,0)/a.length:0;
  const longOn=long.length>=3&&avg(long)>0,shortOn=short.length>=3&&avg(short)>0;
  const signals=test.filter(x=>x.score>0&&longOn&&Math.abs(x.trend)>=trendMin&&x.vol<=volMax||x.score<0&&shortOn&&Math.abs(x.trend)>=trendMin&&x.vol<=volMax).map(x=>({...x,side:x.score>0?"Long":"Short",signed:x.forward*x.score}));
  const mean=signals.length?signals.reduce((s,x)=>s+x.signed,0)/signals.length:0,hit=signals.length?signals.filter(x=>x.signed>0).length/signals.length*100:0,comp=signals.reduce((v,x)=>v*(1+x.signed/100),1)-1;
  const baseline=test.reduce((s,x)=>s+x.forward,0)/test.length;
  $("jsrSummary").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['Matched sessions',rows.length],['Train / test',train.length+" / "+test.length],['OOS joint signals',signals.length],['OOS directional hit',signals.length>=10?hit.toFixed(1)+"%":"Low sample"],['Avg signed OOS return',signals.length>=10?mean.toFixed(3)+"%":"Low sample"],['Compounded OOS return',signals.length>=10?(comp*100).toFixed(2)+"%":"Low sample"],['Test market baseline',baseline.toFixed(3)+"%"]].map(x=>'<div class="card"><small>'+x[0]+'</small><h3 style="font-size:1rem">'+x[1]+'</h3></div>').join("")+'</div><p>Training-qualified directions: Long '+(longOn?"enabled":"disabled")+'; Short '+(shortOn?"enabled":"disabled")+'. Trend filter '+trendMin+'%; volatility ceiling '+volMax+'%. '+(signals.length>=10?"At least 10 OOS signals; still needs independent validation and realistic costs.":"Fewer than 10 OOS signals: do not infer a reliable edge.")+'</p>';
  $("jsrRows").innerHTML='<table style="width:100%;border-collapse:collapse;min-width:720px"><thead><tr><th style="text-align:left;padding:7px">Session</th><th style="text-align:left;padding:7px">Signal</th><th style="text-align:right;padding:7px">Trend %</th><th style="text-align:right;padding:7px">Volatility %</th><th style="text-align:right;padding:7px">Forward %</th><th style="text-align:right;padding:7px">Signed %</th></tr></thead><tbody>'+test.map(x=>{const side=signals.includes(x)?(x.score>0?"Long":"Short"):"No trade";return '<tr><td style="padding:7px">'+x.session+'</td><td style="padding:7px">'+side+'</td><td style="padding:7px;text-align:right">'+x.trend.toFixed(2)+'</td><td style="padding:7px;text-align:right">'+x.vol.toFixed(2)+'</td><td style="padding:7px;text-align:right">'+x.forward.toFixed(3)+'</td><td style="padding:7px;text-align:right">'+(side==="No trade"?"—":(x.forward*x.score).toFixed(3))+'</td></tr>'}).join("")+'</tbody></table>';
  out={key,h,trendMin,volMax,share,rows,test,signals,longOn,shortOn,mean,hit,comp,baseline};
 }catch(e){$("jsrSummary").textContent=e.message||String(e);$("jsrRows").innerHTML="";out=null}}
 $("jsrRun").addEventListener("click",run);
 $("jsrExport").addEventListener("click",()=>{if(!out)run();if(!out)return;const a=out,lines=[["market","horizon","train_share","trend_threshold_pct","volatility_ceiling_pct","session","sentiment_score","trend_pct","annualized_vol_pct","forward_return_pct","signal","signed_return_pct"]];a.test.forEach(x=>{const sig=a.signals.find(y=>y.session===x.session);lines.push([a.key,a.h,a.share,a.trendMin,a.volMax,x.session,x.score,x.trend.toFixed(4),x.vol.toFixed(4),x.forward.toFixed(5),sig?sig.side:"No trade",sig?sig.signed.toFixed(5):""])});const csv=lines.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const u=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const aTag=document.createElement("a");aTag.href=u;aTag.download="joint-news-price-volatility-oos.csv";aTag.click();URL.revokeObjectURL(u)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initJointSignalResearch,4300));else setTimeout(initJointSignalResearch,4300);
})();


(function(){
function initJointWalkForward(){
 if(document.getElementById("jointWalkForwardAudit"))return;
 const anchor=document.getElementById("jointSignalResearch");if(!anchor)return;
 const p=document.createElement("section");p.id="jointWalkForwardAudit";p.className="panel";
 p.style.cssText="margin:16px 0 24px;padding:20px;border:1px solid var(--border,#334155);border-radius:16px;background:var(--card,rgba(15,23,42,.55))";
 p.innerHTML='<h2 style="margin:0 0 6px">Joint Signal · Rolling Walk-Forward Validation</h2><p class="muted">Tests the news + price + volatility signal over three sequential out-of-sample windows. Each window uses only earlier observations to qualify Long/Short directions; no future test labels are used for training.</p><div style="display:flex;gap:10px;flex-wrap:wrap;align-items:end"><label>Initial training share (%)<input id="jwfTrain" type="number" min="40" max="70" step="5" value="50"></label><label>Minimum training signals / side<input id="jwfMin" type="number" min="3" max="20" value="5"></label><button id="jwfRun" type="button">Run 3-Window Walk-Forward</button><button id="jwfExport" type="button" class="secondary">Export Walk-Forward CSV</button></div><div id="jwfSummary" class="muted" style="margin-top:12px">Run the Joint News + Price + Volatility Research above first.</div><div id="jwfRows" style="overflow:auto;margin-top:12px"></div><p class="muted">The first 50% (default) is initial training; remaining observations are divided into three consecutive test windows. Sentiment direction is enabled only if its prior training mean is positive. Forward returns overlap and are not independent. Results are descriptive, not a forecast or profit guarantee. This remains imported-headline research, not a live news feed.</p>';
 anchor.insertAdjacentElement("afterend",p);
 const $=id=>document.getElementById(id);let result=null;
 const pos=["rise","rises","gain","gains","surge","bullish","strong","growth","rebound","rally","higher","easing","cooling","beat","upgrade","inflow"],neg=["fall","falls","drop","drops","decline","bearish","weak","crash","risk","fear","war","conflict","sanction","inflation","hawkish","loss","lower","recession","default","selloff"];
 function sentiment(s){const t=s.toLowerCase();let v=0;pos.forEach(w=>v+=(t.match(new RegExp("\\b"+w+"\\b","g"))||[]).length);neg.forEach(w=>v-=(t.match(new RegExp("\\b"+w+"\\b","g"))||[]).length);return Math.sign(v)}
 function run(){try{
  const key=document.getElementById("nsrMarket")?.value||"gold_futures",h=+(document.getElementById("jsrHorizon")?.value||5),trendMin=+(document.getElementById("jsrTrend")?.value||.2),volMax=+(document.getElementById("jsrVol")?.value||60),share=+$("jwfTrain").value,minSide=+$("jwfMin").value;
  if(!(share>=40&&share<=70&&minSide>=3&&minSide<=20))throw Error("Training 40–70% aur min signals 3–20 rakhein.");
  const candles=dashboardMarketData?.[key]?.candles;if(!Array.isArray(candles))throw Error("Historical market data unavailable.");
  const px=candles.map(x=>({date:String(x.date||"").slice(0,10),close:+x.close})).filter(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.close>0&&Number.isFinite(x.close)).sort((a,b)=>a.date.localeCompare(b.date));
  const headlines=(document.getElementById("nsrHeadlines")?.value||"").split(/\r?\n/).map(line=>{const i=line.indexOf(",");return i<0?null:{date:line.slice(0,i).trim(),headline:line.slice(i+1).trim()}}).filter(x=>x&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&x.headline);
  const map=new Map();headlines.forEach(x=>{const i=px.findIndex(y=>y.date>=x.date);if(i<21||i+h>=px.length)return;const session=px[i].date,base=px[i-1].close,trend=(base/px[i-6].close-1)*100;const r=[];for(let j=i-20;j<i;j++)r.push(px[j].close/px[j-1].close-1);const m=r.reduce((a,b)=>a+b,0)/r.length,vol=Math.sqrt(r.reduce((a,b)=>a+(b-m)**2,0)/(r.length-1)*252)*100,forward=(px[i+h].close/base-1)*100;const a=map.get(session)||{session,score:0,trend,vol,forward:0,n:0};a.score+=sentiment(x.headline);a.forward+=forward;a.n++;map.set(session,a)});
  const rows=[...map.values()].map(x=>({...x,score:Math.sign(x.score),forward:x.forward/x.n})).filter(x=>x.score!==0&&Math.abs(x.trend)>=trendMin&&x.vol<=volMax).sort((a,b)=>a.session.localeCompare(b.session));
  if(rows.length<40)throw Error("Filtered sessions "+rows.length+"; 40 or more required for three test windows.");
  const initial=Math.floor(rows.length*share/100),remaining=rows.length-initial,windows=[0,1,2].map(i=>rows.slice(initial+Math.floor(remaining*i/3),initial+Math.floor(remaining*(i+1)/3)));
  const avg=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:0;let trained=rows.slice(0,initial);const results=[],allTrades=[];
  windows.forEach((test,i)=>{const lp=trained.filter(x=>x.score>0),sp=trained.filter(x=>x.score<0),lavg=avg(lp.map(x=>x.forward)),savg=avg(sp.map(x=>-x.forward)),longOn=lp.length>=minSide&&lavg>0,shortOn=sp.length>=minSide&&savg>0;const trades=test.filter(x=>x.score>0&&longOn||x.score<0&&shortOn).map(x=>({...x,side:x.score>0?"Long":"Short",signed:x.forward*x.score,window:i+1}));const hit=trades.length?trades.filter(x=>x.signed>0).length/trades.length*100:0,mean=avg(trades.map(x=>x.signed)),comp=trades.reduce((v,x)=>v*(1+x.signed/100),1)-1;results.push({window:i+1,train:trained.length,test:test.length,signals:trades.length,longOn,shortOn,hit,mean,comp,from:test[0]?.session,to:test[test.length-1]?.session});allTrades.push(...trades);trained=trained.concat(test)});
  const total=allTrades.length,mean=avg(allTrades.map(x=>x.signed)),hit=total?allTrades.filter(x=>x.signed>0).length/total*100:0,comp=allTrades.reduce((v,x)=>v*(1+x.signed/100),1)-1;
  $("jwfSummary").innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:10px">'+[['Eligible sessions',rows.length],['Initial training',initial],['OOS signals',total],['Combined OOS hit rate',total>=10?hit.toFixed(1)+"%":"Low sample"],['Avg OOS signed return',total>=10?mean.toFixed(3)+"%":"Low sample"],['Compounded OOS return',total>=10?(comp*100).toFixed(2)+"%":"Low sample"]].map(x=>'<div class="card"><small>'+x[0]+'</small><h3 style="font-size:1rem">'+x[1]+'</h3></div>').join("")+'</div><p>Combined OOS result is descriptive only. '+(total>=30?"At least 30 OOS signals across windows; still not independent evidence.":"Fewer than 30 OOS signals: sample remains limited.")+'</p>';
  $("jwfRows").innerHTML='<table style="width:100%;border-collapse:collapse;min-width:760px"><thead><tr><th style="text-align:left;padding:7px">Window</th><th style="text-align:left;padding:7px">Test dates</th><th style="text-align:right;padding:7px">Train / test</th><th style="text-align:right;padding:7px">Signals</th><th style="text-align:right;padding:7px">Hit rate</th><th style="text-align:right;padding:7px">Avg signed</th><th style="text-align:right;padding:7px">Compounded</th></tr></thead><tbody>'+results.map(x=>'<tr><td style="padding:7px">'+x.window+'</td><td style="padding:7px">'+x.from+' → '+x.to+'</td><td style="padding:7px;text-align:right">'+x.train+' / '+x.test+'</td><td style="padding:7px;text-align:right">'+x.signals+'</td><td style="padding:7px;text-align:right">'+(x.signals?x.hit.toFixed(1)+"%":"—")+'</td><td style="padding:7px;text-align:right">'+(x.signals?x.mean.toFixed(3)+"%":"—")+'</td><td style="padding:7px;text-align:right">'+(x.signals?(x.comp*100).toFixed(2)+"%":"—")+'</td></tr>').join("")+'</tbody></table>';
  result={key,h,trendMin,volMax,share,minSide,results,allTrades};
 }catch(e){$("jwfSummary").textContent=e.message||String(e);$("jwfRows").innerHTML="";result=null}}
 $("jwfRun").addEventListener("click",run);
 $("jwfExport").addEventListener("click",()=>{if(!result)run();if(!result)return;const a=result,lines=[["market","horizon","window","session","signal","trend_filter_pct","vol_filter_pct","forward_return_pct","signed_return_pct"],...a.allTrades.map(x=>[a.key,a.h,x.window,x.session,x.side,a.trendMin,a.volMax,x.forward.toFixed(5),x.signed.toFixed(5)])];const csv=lines.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");const u=URL.createObjectURL(new Blob(["\uFEFF"+csv],{type:"text/csv;charset=utf-8"}));const link=document.createElement("a");link.href=u;link.download="joint-signal-three-window-walk-forward.csv";link.click();URL.revokeObjectURL(u)});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(initJointWalkForward,4600));else setTimeout(initJointWalkForward,4600);
})();
