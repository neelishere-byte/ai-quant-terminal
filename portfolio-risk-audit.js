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
