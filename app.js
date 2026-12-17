(() => {
"use strict";
const KEY="finanze-v1";
const euro=n=>new Intl.NumberFormat("it-IT",{style:"currency",currency:"EUR"}).format(Number(n)||0);
const pad=n=>String(n).padStart(2,"0");
const localDate=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const monthKey=d=>String(d).slice(0,7);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
const $=id=>document.getElementById(id);
const defaultLoans=[
{name:"Finanziamento 1",amount:298},{name:"Finanziamento 2",amount:70},
{name:"Finanziamento 3",amount:666},{name:"Finanziamento 4",amount:323},
{name:"Finanziamento 5",amount:312},{name:"Finanziamento 6",amount:67},
{name:"Finanziamento 7",amount:62}
];
const defaults={transactions:[],budgets:{},loans:[],wallet:{account:4456,cash:100,cardAvailable:688},monthlyBudget:400,recurrenceStart:"2027-01"};
function loadState(){
 let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||"{}")}catch(e){console.error("Dati locali non leggibili",e)}
 const s={...defaults,...saved};
 s.wallet={...defaults.wallet,...(saved.wallet||{})};
 s.transactions=Array.isArray(saved.transactions)?saved.transactions:[];
 s.budgets=saved.budgets&&typeof saved.budgets==="object"?saved.budgets:{};
 s.loans=Array.isArray(saved.loans)&&saved.loans.length?saved.loans:defaultLoans.map(x=>({...x}));
 if(!saved.recurrenceStart)s.recurrenceStart="2027-01";
 return s;
}
let state=loadState(),selectedMonth=monthKey(localDate());
function save(){localStorage.setItem(KEY,JSON.stringify(state))}
const categories=["Alimentari","Casa","Trasporti","Ristoranti","Shopping","Salute","Viaggi","Abbonamenti","Altro"];
$("txCategory").innerHTML=categories.map(c=>`<option value="${c}">${c}</option>`).join("");
function budgetFor(month){return Number(state.budgets[month]??state.monthlyBudget??400)}
function transactionsFor(month){return state.transactions.filter(t=>monthKey(t.date)===month)}
function variableExpenses(month){return transactionsFor(month).filter(t=>t.type==="expense"&&!t.excludeBudget).reduce((s,t)=>s+Number(t.amount||0),0)}
function allRecurring(months=12){
 const now=new Date(),start=new Date(now.getFullYear(),now.getMonth(),1),result=[],startKey=state.recurrenceStart||"2027-01";
 for(let i=0;i<months;i++){
  const d=new Date(start.getFullYear(),start.getMonth()+i,1),key=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;
  if(key<startKey)continue;
  const add=(day,name,amount,type)=>{const date=`${key}-${pad(day)}`,recurrenceKey=`${key}:${name}`;if(!state.transactions.some(t=>t.recurrenceKey===recurrenceKey))result.push({date,name,amount:Number(amount),type,recurrenceKey})};
  add(2,"Entrata ricorrente",880,"income");
  state.loans.forEach((loan,index)=>add(5,loan.name||`Finanziamento ${index+1}`,loan.amount,"expense"));
  add(10,"Spesa fissa",91,"expense");
 }
 return result.sort((a,b)=>a.date.localeCompare(b.date));
}
function totals(){return{income:880,expenses:91+state.loans.reduce((s,l)=>s+Number(l.amount||0),0)}}
function forecastBalance(days=90){
 const end=new Date();end.setDate(end.getDate()+days);
 let balance=Number(state.wallet.account);
 allRecurring(12).forEach(r=>{const d=new Date(r.date+"T12:00:00");if(d>new Date(localDate()+"T00:00:00")&&d<=end)balance+=r.type==="income"?r.amount:-r.amount});
 return balance;
}
function render(){
 const t=totals();
 $("accountBalance").textContent=euro(state.wallet.account);
 $("cashBalance").textContent=euro(state.wallet.cash);
 $("cardBalance").textContent=euro(state.wallet.cardAvailable);
 $("incomeTotal").textContent=euro(t.income);
 $("expenseTotal").textContent=euro(t.expenses);
 $("monthLabel").textContent=new Date().toLocaleDateString("it-IT",{month:"long",year:"numeric"});
 $("forecastLabel").textContent=`Previsione 90 gg: ${euro(forecastBalance())}`;
 renderBudget();renderDue();renderMonth();renderTransactions();renderLoans();renderForecast();
}
function renderBudget(){
 const limit=budgetFor(monthKey(localDate())),spent=variableExpenses(monthKey(localDate())),remaining=limit-spent;
 $("budgetRemaining").textContent=euro(remaining);$("budgetSpent").textContent=`Speso: ${euro(spent)}`;$("budgetLimit").textContent=`Budget: ${euro(limit)}`;
 $("budgetProgress").style.width=`${limit>0?Math.min(100,spent/limit*100):0}%`;
 $("budgetProgress").classList.toggle("over",remaining<0);$("budgetRemaining").style.color=remaining<0?"var(--red)":"var(--green)";
}
function renderDue(){
 const upcoming=allRecurring(12).filter(r=>r.date>=localDate()).slice(0,6);
 $("dueCount").textContent=upcoming.length;$("dueList").classList.toggle("empty",!upcoming.length);
 $("dueList").innerHTML=upcoming.length?upcoming.map(r=>`<div class="item"><div class="item-main"><div class="item-title">${esc(r.name)}</div><div class="item-sub">${fmt(r.date)} · ${r.type==="income"?"Entrata":"Uscita"}</div></div><div class="item-amount ${r.type==="income"?"positive":"negative"}">${r.type==="income"?"+":"−"}${euro(r.amount)}</div><button class="text-btn" data-register="${esc(r.recurrenceKey)}">Registra</button></div>`).join(""):"Nessuna scadenza imminente.";
 document.querySelectorAll("[data-register]").forEach(b=>b.addEventListener("click",()=>registerRecurrence(b.dataset.register)));
}
function renderMonth(){
 const list=transactionsFor(selectedMonth),income=list.filter(t=>t.type==="income").reduce((s,t)=>s+Number(t.amount),0),expense=list.filter(t=>t.type==="expense").reduce((s,t)=>s+Number(t.amount),0);
 $("selectedMonth").textContent=new Date(selectedMonth+"-01T12:00:00").toLocaleDateString("it-IT",{month:"long",year:"numeric"});
 $("monthIncome").textContent=euro(income);$("monthExpense").textContent=euro(expense);
 const groups={};list.filter(t=>t.type==="expense").forEach(t=>{const c=t.category||"Altro";groups[c]=(groups[c]||0)+Number(t.amount)});
 const entries=Object.entries(groups).sort((a,b)=>b[1]-a[1]),max=Math.max(1,...entries.map(x=>x[1]));
 $("categoryBars").classList.toggle("empty",!entries.length);
 $("categoryBars").innerHTML=entries.length?entries.map(([name,value])=>`<div class="bar-row"><div class="bar-top"><span>${esc(name)}</span><span>${euro(value)}</span></div><div class="track"><div class="fill" style="width:${value/max*100}%"></div></div></div>`).join(""):"Nessuna spesa registrata.";
}
function transactionHtml(t){
 const positive=t.type==="income";
 return `<div class="item"><div class="item-main"><div class="item-title">${esc(t.description||"Movimento")}</div><div class="item-sub">${fmt(t.date)} · ${esc(t.category||t.method||"")}</div></div><div class="item-amount ${positive?"positive":"negative"}">${positive?"+":"−"}${euro(t.amount)}</div><button class="text-btn" data-delete="${esc(t.id)}">Elimina</button></div>`;
}
function renderTransactions(){
 const list=[...state.transactions].sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,5);
 $("transactionList").classList.toggle("empty",!list.length);$("transactionList").innerHTML=list.length?list.map(transactionHtml).join(""):"Ancora nessun movimento registrato.";
 $("allList").innerHTML=[...state.transactions].sort((a,b)=>String(b.date).localeCompare(String(a.date))).map(transactionHtml).join("")||"Nessun movimento.";
 document.querySelectorAll("[data-delete]").forEach(b=>b.addEventListener("click",()=>deleteTransaction(b.dataset.delete)));
}
function renderLoans(){
 $("loanList").innerHTML=state.loans.map((l,i)=>`<div class="item"><div class="item-main"><div class="item-title">${esc(l.name||`Finanziamento ${i+1}`)}</div><div class="item-sub">Addebito ricorrente il giorno 5</div></div><div class="item-amount negative">${euro(l.amount)}</div></div>`).join("");
}
function renderForecast(){
 const items=allRecurring(3).filter(r=>r.date>=localDate()).slice(0,6);
 $("forecastList").innerHTML=items.map(r=>`<div class="item"><div class="item-main"><div class="item-title">${esc(r.name)}</div><div class="item-sub">${fmt(r.date)}</div></div><div class="item-amount ${r.type==="income"?"positive":"negative"}">${r.type==="income"?"+":"−"}${euro(r.amount)}</div></div>`).join("")||"Nessuna previsione disponibile.";
}
function fmt(d){return new Date(d+"T12:00:00").toLocaleDateString("it-IT")}
function esc(v){return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function addTransaction(data){
 const amount=Number(data.amount);if(!Number.isFinite(amount)||amount<=0){alert("Inserisci un importo valido.");return}
 const tx={id:uid(),...data,amount};
 if(tx.type==="expense"){if(tx.method==="account")state.wallet.account-=amount;if(tx.method==="cash")state.wallet.cash-=amount;if(tx.method==="card")state.wallet.cardAvailable-=amount}
 else{if(tx.method==="cash")state.wallet.cash+=amount;else state.wallet.account+=amount}
 state.transactions.push(tx);save();render();
}
function deleteTransaction(id){
 const tx=state.transactions.find(t=>t.id===id);if(!tx)return;
 if(!confirm("Eliminare il movimento e ripristinare il saldo?"))return;
 if(tx.type==="expense"){if(tx.method==="account")state.wallet.account+=Number(tx.amount);if(tx.method==="cash")state.wallet.cash+=Number(tx.amount);if(tx.method==="card")state.wallet.cardAvailable+=Number(tx.amount)}
 else{if(tx.method==="cash")state.wallet.cash-=Number(tx.amount);else state.wallet.account-=Number(tx.amount)}
 state.transactions=state.transactions.filter(t=>t.id!==id);save();render();
}
function registerRecurrence(key){
 const r=allRecurring(12).find(x=>x.recurrenceKey===key);if(!r)return;
 addTransaction({type:r.type,description:r.name,amount:r.amount,category:r.type==="income"?"Entrate":"Finanziamenti",method:"account",date:r.date,recurrenceKey:r.recurrenceKey,excludeBudget:true});
 toast("Scadenza registrata");
}
function toast(msg){$("toast").textContent=msg;$("toast").classList.add("show");setTimeout(()=>$("toast").classList.remove("show"),2300)}
function openDialog(id){const d=$(id);if(d&&!d.open)d.showModal()}
document.querySelectorAll("[data-open]").forEach(b=>b.addEventListener("click",()=>openDialog(b.dataset.open)));
document.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",()=>b.closest("dialog").close()));
$("transactionForm").addEventListener("submit",e=>{
 e.preventDefault();addTransaction({type:$("txType").value,description:$("txDescription").value.trim(),amount:$("txAmount").value,category:$("txCategory").value,method:$("txMethod").value,date:$("txDate").value});
 e.target.reset();$("txDate").value=localDate();$("transactionModal").close();toast("Movimento salvato");
});
$("cardPaymentForm").addEventListener("submit",e=>{
 e.preventDefault();const amount=Number($("cardPaymentAmount").value);
 if(amount<=0||amount>state.wallet.account){alert("Importo non valido o saldo del conto insufficiente.");return}
 state.wallet.account-=amount;state.wallet.cardAvailable+=amount;
 state.transactions.push({id:uid(),type:"expense",description:"Pagamento carta di credito",amount,category:"Pagamento carta",method:"account",date:$("cardPaymentDate").value,excludeBudget:true,cardSettlement:true});
 save();render();e.target.reset();$("cardPaymentModal").close();toast("Pagamento carta registrato");
});
$("editBudget").addEventListener("click",()=>{$("budgetAmount").value=budgetFor(monthKey(localDate()));openDialog("budgetModal")});
$("budgetForm").addEventListener("submit",e=>{e.preventDefault();const v=Number($("budgetAmount").value);if(v<=0)return;state.budgets[monthKey(localDate())]=v;save();render();$("budgetModal").close();toast("Budget aggiornato")});
$("prevMonth").addEventListener("click",()=>{const d=new Date(selectedMonth+"-01T12:00:00");d.setMonth(d.getMonth()-1);selectedMonth=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;renderMonth()});
$("nextMonth").addEventListener("click",()=>{const d=new Date(selectedMonth+"-01T12:00:00");d.setMonth(d.getMonth()+1);selectedMonth=`${d.getFullYear()}-${pad(d.getMonth()+1)}`;renderMonth()});
$("allTransactions").addEventListener("click",()=>openDialog("allModal"));$("tabMovements").addEventListener("click",()=>openDialog("allModal"));
function download(name,content,type){const blob=new Blob([content],{type}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function exportBackup(){download("finplan-backup.json",JSON.stringify(state,null,2),"application/json")}
function exportCsv(){const rows=[["Data","Tipo","Descrizione","Importo","Metodo","Categoria"]];state.transactions.forEach(t=>rows.push([t.date,t.type,t.description,t.amount,t.method,t.category]));const csv=rows.map(r=>r.map(v=>`"${String(v??"").replace(/"/g,'""')}"`).join(";")).join("\n");download("finplan-movimenti.csv","\uFEFF"+csv,"text/csv;charset=utf-8")}
$("exportBtn").addEventListener("click",exportBackup);$("exportBackup").addEventListener("click",exportBackup);$("csvBtn").addEventListener("click",exportCsv);
$("importFile").addEventListener("change",async e=>{
 const file=e.target.files[0];if(!file)return;
 try{const imported=JSON.parse(await file.text());if(!confirm("L'importazione sostituirà i dati attualmente presenti. Vuoi continuare?"))return;if(!imported||!Array.isArray(imported.transactions)||!imported.wallet)throw new Error("Formato backup non valido");state={...defaults,...imported,wallet:{...defaults.wallet,...imported.wallet}};save();render();toast("Backup importato")}
 catch(err){alert("Impossibile importare il backup: "+err.message)}finally{e.target.value=""}
});
document.querySelectorAll(".tab[data-section]").forEach(b=>b.addEventListener("click",()=>{
 document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));b.classList.add("active");
 const target=b.dataset.section==="loans"?$("loansSection"):b.dataset.section==="budget"?document.querySelector(".budget-highlight"):document.querySelector(".hero");
 target.scrollIntoView({behavior:"smooth",block:"start"});
}));
$("txDate").value=localDate();$("cardPaymentDate").value=localDate();
if("serviceWorker"in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(console.error));
save();render();
})();