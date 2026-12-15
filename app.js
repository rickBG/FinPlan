const CATEGORIES = ["Casa","Alimentari","Trasporti","Ristoranti e svago","Salute","Shopping","Utenze","Viaggi","Finanziamenti","Altro","Stipendio","Bonus","Rimborsi","Investimenti"];
const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(Number(n)||0);
const today = () => new Date().toISOString().slice(0,10);
let state = JSON.parse(localStorage.getItem("finanze-v1") || '{"transactions":[],"budgets":{},"loans":[]}');
let shownMonth = new Date();
function save(){localStorage.setItem("finanze-v1",JSON.stringify(state));render();}
function monthKey(d){return d.slice(0,7);}
function txMonth(){return shownMonth.getFullYear()+"-"+String(shownMonth.getMonth()+1).padStart(2,"0");}
function monthTransactions(){return state.transactions.filter(t=>monthKey(t.date)===txMonth());}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function render(){
 const tx=monthTransactions(), income=tx.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0), expense=tx.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0);
 $("monthLabel").textContent=new Intl.DateTimeFormat("it-IT",{month:"long",year:"numeric"}).format(shownMonth);
 $("monthBalance").textContent=money(income-expense); $("incomeTotal").textContent=money(income); $("expenseTotal").textContent=money(expense);
 $("expenseCount").textContent=tx.filter(t=>t.type==="expense").length+" movimenti";
 const sums={}; tx.filter(t=>t.type==="expense").forEach(t=>sums[t.category]=(sums[t.category]||0)+t.amount);
 const cats=Object.entries(sums).sort((a,b)=>b[1]-a[1]);
 $("categoryBars").className="bars"+(cats.length?"":" empty");
 $("categoryBars").innerHTML=cats.length?cats.map(([c,v])=>`<div class="bar-row"><div class="bar-top"><span>${escapeHtml(c)}</span><strong>${money(v)}</strong></div><div class="track"><div class="fill" style="width:${Math.max(2,v/expense*100)}%"></div></div></div>`).join(""):"Nessuna spesa registrata nel mese.";
 const sorted=[...tx].sort((a,b)=>b.date.localeCompare(a.date)||b.id-a.id);
 $("transactionList").className="list"+(sorted.length?"":" empty");
 $("transactionList").innerHTML=sorted.length?sorted.slice(0,5).map(txHtml).join(""):"Ancora nessun movimento.";
 $("allList").innerHTML=[...state.transactions].sort((a,b)=>b.date.localeCompare(a.date)).map(txHtml).join("")||'<div class="empty">Nessun movimento.</div>';
 $("loanList").className="list"+(state.loans.length?"":" empty");
 $("loanList").innerHTML=state.loans.length?state.loans.map((l,i)=>`<div class="item"><div class="dot">▤</div><div class="item-main"><strong>${escapeHtml(l.name)}</strong><small>Rata ${money(l.payment)} · Residuo ${money(l.residual)}</small><div class="loan-meta">${l.due?"Prossima scadenza: "+new Date(l.due+"T12:00:00").toLocaleDateString("it-IT"):"Scadenza non indicata"}</div></div><button class="text-btn" data-delete-loan="${i}">Elimina</button></div>`).join(""):"Aggiungi rate e debiti da monitorare.";
 const bEntries=Object.entries(state.budgets);
 $("budgetList").className="list"+(bEntries.length?"":" empty");
 $("budgetList").innerHTML=bEntries.length?bEntries.map(([cat,limit])=>{const used=tx.filter(t=>t.type==="expense"&&t.category===cat).reduce((a,t)=>a+t.amount,0);return `<div class="bar-row"><div class="bar-top"><span>${escapeHtml(cat)}</span><strong>${money(used)} / ${money(limit)}</strong></div><div class="track"><div class="fill" style="width:${Math.min(100,used/limit*100)}%;background:${used>limit?"#d34f58":"#5275ec"}"></div></div></div>`}).join(""):"Imposta un limite per le categorie di spesa.";
}
function txHtml(t){return `<div class="item"><div class="dot">${t.type==="income"?"↙":"↗"}</div><div class="item-main"><strong>${escapeHtml(t.description)}</strong><small>${escapeHtml(t.category)} · ${new Date(t.date+"T12:00:00").toLocaleDateString("it-IT")}</small></div><div class="amount ${t.type==="income"?"positive":"negative"}">${t.type==="income"?"+":"−"}${money(t.amount)}</div></div>`}
function fillCategories(){["txCategory","budgetCategory"].forEach(id=>$(id).innerHTML=CATEGORIES.map(c=>`<option>${c}</option>`).join(""))}
function open(id){$(id).showModal()}
function toast(s){$("toast").textContent=s;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2200)}
document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>open(b.dataset.open)));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
$("prevMonth").onclick=()=>{shownMonth.setMonth(shownMonth.getMonth()-1);render()};
$("nextMonth").onclick=()=>{shownMonth.setMonth(shownMonth.getMonth()+1);render()};
$("txDate").value=today(); fillCategories();
$("transactionForm").onsubmit=e=>{e.preventDefault();state.transactions.push({id:Date.now(),type:$("txType").value,description:$("txDescription").value.trim(),amount:Number($("txAmount").value),category:$("txCategory").value,date:$("txDate").value});save();e.target.closest("dialog").close();e.target.reset();$("txDate").value=today();toast("Movimento salvato")};
$("budgetForm").onsubmit=e=>{e.preventDefault();state.budgets[$("budgetCategory").value]=Number($("budgetAmount").value);save();e.target.closest("dialog").close();toast("Budget aggiornato")};
$("loanForm").onsubmit=e=>{e.preventDefault();state.loans.push({name:$("loanName").value.trim(),payment:Number($("loanPayment").value),residual:Number($("loanResidual").value),due:$("loanDue").value});save();e.target.closest("dialog").close();e.target.reset();toast("Finanziamento salvato")};
$("loanList").addEventListener("click",e=>{const b=e.target.closest("[data-delete-loan]");if(b&&confirm("Eliminare questo finanziamento?")){state.loans.splice(Number(b.dataset.deleteLoan),1);save()}});
$("allTransactions").onclick=()=>open("allModal");$("tabMovements").onclick=()=>open("allModal");
$("exportBtn").onclick=()=>download("backup-finanze.json",JSON.stringify(state,null,2),"application/json");
$("csvBtn").onclick=()=>{const rows=[["data","tipo","descrizione","categoria","importo"],...state.transactions.map(t=>[t.date,t.type,t.description,t.category,t.amount])];download("movimenti.csv",rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(";")).join("\n"),"text/csv")};
function download(name,data,type){const a=document.createElement("a"),url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
$("importFile").onchange=async e=>{try{const obj=JSON.parse(await e.target.files[0].text());if(!Array.isArray(obj.transactions)||!Array.isArray(obj.loans)||typeof obj.budgets!=="object")throw Error();if(confirm("Sostituire i dati attuali con il backup?")){state=obj;save();toast("Backup importato")}}catch{alert("File di backup non valido.")}e.target.value=""};
$("resetBtn").onclick=()=>{if(confirm("Attenzione: verranno cancellati tutti i movimenti, budget e finanziamenti. Continuare?")){state={transactions:[],budgets:{},loans:[]};save();toast("Dati cancellati")}};
if("serviceWorker" in navigator && location.protocol.startsWith("http"))navigator.serviceWorker.register("./service-worker.js").catch(()=>{});
render();
