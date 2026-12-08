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
