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