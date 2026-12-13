// Классические скрипты работают напрямую с file://.
const $ = (s) => document.querySelector(s),
  main = $("main"),
  modal = $("dialog");
const page = location.pathname.split("/").pop().split(".")[0] || "index",
  params = new URLSearchParams(location.search);
const esc = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
const money = (v) => v.toLocaleString("ru-RU") + " ₸",
  price = (p) => Math.round((p.price * (100 - p.discount)) / 100);
const statuses = ["Новый", "Принят", "Отправлен", "Доставлен"];
const db = JSON.parse(localStorage.getItem("mini.v1") || "null") || {
  products: initial,
  users: ["admin", "aliya", "dana"].map((n, i) => ({
    id: i + 1,
    email: n + "@minishop.kz",
    name: ["Администратор", "Алия", "Дана"][i],
    pass: i ? "demo123" : "admin123",
    role: i ? "client" : "admin",
    points: 1200,
    addresses: ["Алматы, ул. Абая, 25"],
  })),
  orders: [],
  guest: {},
  subscribers: [],
};
const products = db.products,
  find = (id) => products.find((p) => p.id == id);
if (!db.started) {
  for (let i = 1; i <= 18; i++) {
    const p = find(i % 4 ? (i % 7) + 1 : 1);
    db.orders.push({
      id: i,
      uid: (i % 2) + 2,
      name: i % 2 ? "Дана" : "Алия",
      date: Date.now() - i * 123000000,
      address: "Алматы, ул. Абая, 25",
      payment: "Kaspi",
      status: statuses[i % 4],
      total: price(p),
      items: [
        {
          name: p.name,
          size: Object.keys(p.stock)[1],
          color: p.colors[0],
          qty: 1,
          price: price(p),
        },
      ],
    });
  }
  db.started = true;
}
const user = db.users.find((u) => u.id === db.session && !u.blocked),
  me = user || db.guest;
for (const k of ["cart", "wish", "compare", "recent", "chat", "notes", "looks"])
  me[k] ??= [];
let timer;
function toast(s) {
  const el = $("[role=status]");
  el.textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = ""), 2900);
}
function save() {
  try {
    localStorage.setItem("mini.v1", JSON.stringify(db));
    return true;
  } catch {
    alert("Хранилище заполнено. Уменьшите фото.");
    return false;
  }
}
if (localStorage.getItem("mini.v1") !== JSON.stringify(db)) save();
const paths = {
  search: "M17 17l5 5 M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  heart: "M12 21L3 12C-3 4 7 0 12 7C17 0 27 4 21 12Z",
  bag: "M4 7h16l1 14H3Z M8 9V6a4 4 0 0 1 8 0v3",
  person: "M4 21a8 7 0 0 1 16 0 M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11",
  bell: "M3 17h18l-2-4V9a7 7 0 0 0-14 0v4Z M10 20q2 3 4 0",
  arrow: "M3 12h18m-7-7 7 7-7 7",
  star: "M10 3Q10 12 2 13Q10 13 10 22Q11 13 19 13Q11 12 10 3 M19 2v6m-3-3h6",
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
  paths[k] +
  '"/></svg>';
const link = (url, label, cls = "") =>
  '<a class="' + cls + '" href="' + url + '.html">' + label + "</a>";
const btn = (label, action, cls = "") =>
  '<button type="button" class="' +
  cls +
  '" onclick="' +
  action +
  '">' +
  label +
  "</button>";
const options = (arr, v) =>
  arr
    .map(
      (x) => "<option " + (x == v ? "selected" : "") + ">" + esc(x) + "</option>",
    )
    .join("");
function popup(html) {
  modal.innerHTML = btn("Закрыть", "modal.close()", "plain") + html;
  modal.showModal();
}
function header() {
  document.documentElement.classList.toggle("dark", !!db.dark);
  const count = (n) => (n ? "<sup>" + n + "</sup>" : "");
  $("header").innerHTML =
    `<div class="wrap bar">${link("index", "MiniShop<b>.</b>", "logo")}
<nav>${link("catalog", "Каталог")}<a href="catalog.html?sort=new">Новинки</a>${link("stylist", icon("star") + " Стилист")}${link("outfit-builder", "Собрать образ")}</nav>
<form class="search" action="catalog.html"><input name="q" aria-label="Поиск" placeholder="Поиск товаров" autocomplete="off" oninput="suggest(this.value)"><button aria-label="Найти" class="plain">${icon("search")}</button><div id="tips"></div></form>
<div class="tools"><button class="plain" title="Сменить тему" onclick="db.dark=!db.dark;save();header()">${icon("moon")}</button>
<button class="plain" title="Уведомления" onclick="notifications()">${icon("bell")}${count(me.notes.length)}</button>
<a title="Кабинет" href="account.html">${icon("person")}</a><a title="Избранное" href="wishlist.html">${icon("heart")}${count(me.wish.length)}</a><a title="Корзина" href="cart.html">${icon("bag")}${count(me.cart.reduce((a, b) => a + b.qty, 0))}</a></div></div>`;
}
function notifications() {
  popup(
    "<h2>Уведомления</h2><p>Скидка 10% по коду MINI10</p>" +
      me.notes.map((n) => "<p>" + esc(n) + "</p>").join(""),
  );
}
// Обновляем данные открытых вкладок после изменения заказа или роли.
window.addEventListener("storage", (event) => {
  if (event.key === "mini.v1" && event.newValue !== JSON.stringify(db))
    location.reload();
});
document.onclick = (e) => {
  if (!e.target.closest(".search")) $("#tips").innerHTML = "";
};
header();
$("footer").innerHTML =
  link("index", "MiniShop © 2026") +
  link("compare", "Сравнение") +
  link("size-finder", "Мой размер") +
  link("support", "Поддержка") +
  link("account", "Мои заказы") +
  link("admin/dashboard", "Администратор");
