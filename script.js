"use strict";
const data = window.MEAL_DATA;
const $ = id => document.getElementById(id);
const peso = amount => new Intl.NumberFormat("en-PH", {style:"currency", currency:"PHP"}).format(amount / 100);
const today = new Date().toLocaleDateString("en-CA");
const key = "petsa-de-peligro-" + today;
let state = {budget:5000, expenses:[]};
try {
  const saved = JSON.parse(localStorage.getItem(key));
  if (saved && Number.isSafeInteger(saved.budget) && saved.budget >= 0 && Array.isArray(saved.expenses)) state = saved;
} catch (error) { /* Storage may be unavailable when opening a local file. */ }
let limit = 8;
$("budget").value = state.budget / 100;

function save() {
  try { localStorage.setItem(key, JSON.stringify(state)); } catch (error) {}
}
function spent() {
  return state.expenses.reduce((sum, item) => sum + item.cost * 100, 0);
}
function remaining() {
  return state.budget - spent();
}
function affordableCombos() {
  const extras = $("extras").value;
  return data.combinations.filter(c =>
    (extras === "all" || c.snacks.length === Number(extras)) &&
    c.cost * 100 <= remaining()
  ).sort((a,b) => $("sort").value === "low" ? a.cost - b.cost : b.cost - a.cost);
}
function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function render() {
  $("spent").textContent = peso(spent());
  $("remaining").textContent = peso(remaining());
  const combos = affordableCombos();
  $("resultCount").textContent = combos.length + " affordable options · " + Math.min(limit, combos.length) + " shown";
  $("results").replaceChildren();
  for (const c of combos.slice(0, limit)) {
    const card = element("article", undefined, "meal");
    card.append(element("h3", c.food));
    card.append(element("p", [c.drink, ...c.snacks].join(" + "), "items"));
    const prices = element("div", undefined, "meal-price");
    const cost = element("div"); cost.append(element("span","Total cost"), element("strong",peso(c.cost * 100)));
    const change = element("div"); change.append(element("span","Sukli"), element("strong",peso(remaining() - c.cost * 100),"change"));
    prices.append(cost, change);
    const button = element("button","Record purchase","add-btn");
    button.type = "button";
    button.addEventListener("click", () => {
      if (c.cost * 100 > remaining()) return;
      state.expenses.push(c); save(); render();
    });
    card.append(prices, button);
    $("results").append(card);
  }
  $("empty").hidden = combos.length !== 0;
  $("more").hidden = combos.length <= limit;
  $("expenseEmpty").hidden = state.expenses.length > 0;
  $("expenseList").replaceChildren();
  state.expenses.forEach((item, index) => {
    const row = element("li");
    const details = element("div", item.food);
    details.append(element("small", [item.drink,...item.snacks].join(" + ")));
    const price = element("strong", peso(item.cost * 100));
    const remove = element("button", "Remove", "remove");
    remove.type = "button";
    remove.addEventListener("click", () => {
      state.expenses.splice(index, 1); save(); render();
    });
    row.append(details, price, remove); $("expenseList").append(row);
  });
}

$("budgetForm").addEventListener("submit", event => {
  event.preventDefault();
  const newBudget = Math.round(Number($("budget").value) * 100);
  if (!Number.isSafeInteger(newBudget) || newBudget < 0 || newBudget > 10000000) return;
  if (newBudget < spent()) { alert("Budget cannot be lower than recorded expenses. Remove purchases first."); $("budget").value = state.budget / 100; return; }
  state.budget = newBudget; limit = 8; save(); render();
});
for (const id of ["extras", "sort"]) $(id).addEventListener("change", () => {limit=8; render();});
$("more").addEventListener("click", () => {limit += 8; render();});
$("reset").addEventListener("click", () => {
  if (!state.expenses.length || confirm("Clear all recorded purchases for today?")) {
    state.expenses = []; save(); render();
  }
});
$("fcp").textContent = data.foodCount + " × " + data.drinkCount + " = " + data.pairCount + " meal-drink pairs";
$("comb").textContent = data.snackOptions.join(" + ") + " = " + data.snackOptions.reduce((a,b)=>a+b,0) + " snack selections";
$("totalMath").textContent = data.pairCount + " × " + data.snackOptions.reduce((a,b)=>a+b,0) + " = " + data.combinations.length + " total combinations before budget filtering.";
render();
