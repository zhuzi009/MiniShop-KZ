const category = (p) => cats[Math.max(0, p.g - 1)],
  url = (p) => "product.html?id=" + p.id;
const available = (p) => Object.keys(p.stock).filter((s) => p.stock[s] > 0);
const rating = (p) =>
  (
    (p.rating + p.reviews.reduce((a, b) => a + b.stars, 0)) /
    (1 + p.reviews.length)
  ).toFixed(1);
const empty =
  '<div class="panel">Здесь пока пусто. ' +
  link("catalog", "В каталог →") +
  "</div>";
const picture = (p) =>
  '<img class="thumb" alt="' + esc(p.name) + '" src="' + esc(p.photo) + '">';
function cards(arr) {
  return arr.length
    ? '<div class="grid">' +
        arr
          .map(
            (
              p,
            ) => `<article class="card"><div class="picture"><a href="${url(p)}"><img src="${esc(p.photo)}" alt="${esc(p.name)}"></a>
${p.discount ? '<span class="badge">−' + p.discount + "%</span>" : ""}
<button aria-label="Избранное" data-like="${p.id}" class="like ${me.wish.includes(p.id) ? "on" : ""}" onclick="toggleList('wish',${p.id})">${icon("heart")}</button></div>
<a href="${url(p)}"><b>${esc(p.brand)} <small>★ ${rating(p)}</small></b>${esc(p.name)}<br><strong>${money(price(p))}</strong>${p.discount ? "<del>" + money(p.price) + "</del>" : ""}</a></article>`,
          )
          .join("") +
        "</div>"
    : empty;
}
function toggleList(k, id) {
  const list = me[k],
    has = list.includes(id);
  if (!has && k === "compare" && list.length >= 4)
    return toast("Можно сравнить до четырёх товаров");
  if (has) list.splice(list.indexOf(id), 1);
  else list.push(id);
  save();
  header();
  toast(
    has ? "Удалено" : k === "wish" ? "В избранном" : "Добавлено к сравнению",
  );
  document
    .querySelectorAll('[data-like="' + id + '"]')
    .forEach((el) => el.classList.toggle("on", !has));
  if (["wishlist", "compare"].includes(page)) render();
}
function section(title, a) {
  return a.length
    ? '<div class="heading"><h2>' +
        title +
        "</h2>" +
        link("catalog", "В каталог →") +
        "</div>" +
        cards(a.slice(0, 4))
    : "";
}
function sales(p) {
  return db.orders
    .flatMap((o) => o.items)
    .reduce((sum, x) => sum + (x.name === p.name ? x.qty : 0), 0);
}
function home() {
  const seen = me.recent.map(find).filter(Boolean);
  const score = (p) => seen.filter((x) => category(p) === category(x)).length;
  main.innerHTML = `<div class="hero"></div><div class="heading"><h2>Категории</h2>${link("catalog", "Все товары " + icon("arrow"))}</div>
<div class="grid">${cats.map((c, i) => `<a class="category" href="catalog.html?cat=${c}"><img alt="" src="img/${[24, 45, 13, 18][i]}.jpg"><span>${c}<i class="circle">${icon("arrow")}</i></span></a>`).join("")}</div>
${section("Новинки", products.slice(-4).reverse())}
${section(
  "Хиты продаж",
  [...products].sort((a, b) => sales(b) - sales(a)),
)}
${section(
  "Подобрано для вас",
  products
    .filter((p) => !seen.includes(p))
    .reverse()
    .sort((a, b) => score(b) - score(a)),
)}
${section("Вы недавно смотрели", seen)}
<div class="row benefits"><b>Доставка по Казахстану</b><b>Возврат в личном кабинете</b><b>Оплата через Kaspi</b></div>
<h2>Письма MiniShop</h2><form class="row" id="subscribe"><input aria-label="Электронная почта" required type="email" placeholder="Ваша почта"><button class="primary">Подписаться</button></form>`;
  $("#subscribe").onsubmit = (e) => {
    e.preventDefault();
    db.subscribers = [...new Set([...db.subscribers, e.target[0].value])];
    save();
    toast("Подписка оформлена");
    e.target.reset();
  };
  slide(0);
}
function slide(i) {
  const slides = [
    [
      31,
      "Специальное предложение",
      "Скидка 10%<br>на весь каталог",
      "По промокоду <b>MINI10</b> в корзине",
      "catalog",
      "В каталог",
    ],
    [
      1,
      "Персональный подбор",
      "Ваш личный<br>стилист",
      "Соберите образ под свой бюджет",
      "stylist",
      "Подобрать образ",
    ],
    [
      2,
      "Коллекция MiniShop",
      "Время новых<br>сочетаний",
      "Выберите вещи для своего образа",
      "outfit-builder",
      "Собрать образ",
    ],
  ];
  const [pic, tag, title, text, path, cta] = slides[i];
  $(".hero").innerHTML =
    `<img alt="" src="img/${pic}.jpg"><div><div class="tag">${tag}</div><h1>${title}</h1><p>${text}</p>${link(path, cta + icon("arrow"), "btn primary")}</div><div class="slides">${btn('<span style="transform:rotate(180deg)">' + icon("arrow") + "</span>", "slide(" + ((i + 2) % 3) + ")")}${btn(icon("arrow"), "slide(" + ((i + 1) % 3) + ")")}</div>`;
}
const matches = (p, q) =>
  [p.name, p.brand, category(p), groups[p.g]]
    .join(" ")
    .toLowerCase()
    .includes(q.trim().toLowerCase());
function suggest(q) {
  $("#tips").innerHTML = q
    ? products
        .filter((p) => matches(p, q))
        .slice(0, 4)
        .map(
          (p) =>
            '<a href="' +
            url(p) +
            '">' +
            picture(p) +
            esc(p.brand + " · " + p.name) +
            "</a>",
        )
        .join("") || "Ничего не найдено"
    : "";
}
function catalog() {
  const select = (id, title, items, value) =>
    "<label>" +
    title +
    '<select id="' +
    id +
    '"><option value="">Все</option>' +
    options([...new Set(items)], value) +
    "</select></label>";
  const max = Math.max(1000, ...products.map(price));
  main.innerHTML = `<h1>Каталог</h1><div class="shop"><div><button id="fold" onclick="document.querySelector('#filters').classList.toggle('hidden')">Фильтры ↕</button><form id="filters"  class="stack panel">
${select("cat", "Категория", cats, params.get("cat"))}
${select(
  "size",
  "Размер",
  products.flatMap((p) => Object.keys(p.stock)),
)}
${select(
  "color",
  "Цвет",
  products.flatMap((p) => p.colors),
)}
${select(
  "brand",
  "Бренд",
  products.map((p) => p.brand),
)}
<label>Цена до <b id="amount"></b><input id="limit" type="range" min="0" max="${max}" value="${max}"></label>${link("catalog", "Сбросить фильтры")}</form></div>
<div><div class="row" style="margin-bottom:20px"><b id="result"></b><select aria-label="Сортировка" class="end" id="sort">${options(["По популярности", "Сначала дешевле", "Сначала дороже", "Новинки", "По рейтингу"], params.has("sort") ? "Новинки" : "")}</select></div><div id="results"></div></div></div>`;
  if (innerWidth < 760) $("#filters").classList.add("hidden");
  $(".search input").value = params.get("q") || "";
  $("#filters").oninput = $("#sort").onchange = () => filterPage(1);
  filterPage(1);
}
function filterPage(n) {
  const val = (id) => $("#" + id).value;
  $("#amount").textContent = money(+val("limit"));
  const a = products.filter(
    (p) =>
      matches(p, params.get("q") || "") &&
      price(p) <= val("limit") &&
      (!val("cat") || category(p) === val("cat")) &&
      (!val("brand") || p.brand === val("brand")) &&
      (!val("size") || p.stock[val("size")] > 0) &&
      (!val("color") || p.colors.includes(val("color"))),
  );
  a.sort(
    [
      (a, b) => sales(b) - sales(a),
      (a, b) => price(a) - price(b),
      (a, b) => price(b) - price(a),
      (a, b) => b.id - a.id,
      (a, b) => rating(b) - rating(a),
    ][$("#sort").selectedIndex],
  );
  $("#result").textContent = "Найдено товаров · " + a.length;
  $("#results").innerHTML =
    cards(a.slice((n - 1) * 9, n * 9)) +
    '<div class="row" style="margin-top:24px">' +
    Array.from({ length: Math.ceil(a.length / 9) }, (_, i) =>
      btn(
        i + 1,
        "filterPage(" + (i + 1) + ");scrollTo(0,0)",
        n === i + 1 ? "active" : "",
      ),
    ).join("") +
    "</div>";
}
function product() {
  const p = find(params.get("id") || 1);
  if (!p) {
    main.innerHTML = empty;
    return;
  }
  me.recent = [p.id, ...me.recent.filter((i) => i !== p.id)].slice(0, 20);
  save();
  const sizes = available(p);
  main.innerHTML = `<div class="split"><div><div style="overflow:hidden;border-radius:16px"><img id="large" style="height:min(58vh,115vw);transition:.4s" src="${esc(p.photo)}" alt="${esc(p.name)}"></div><div class="row" style="margin-top:12px">${["Общий вид", "Деталь сверху", "Деталь снизу", ...(p.angles || []).map((_, i) => "Ракурс " + (i + 2))].map((s, i) => btn(s, "zoom(" + i + ")")).join("")}</div></div>
<div class="stack"><b>${esc(p.brand)} · ★ ${rating(p)}</b><h1 style="margin:0">${esc(p.name)}</h1>
<div class="big">${money(price(p))} ${p.discount ? '<del style="font-size:18px">' + money(p.price) + "</del>" : ""}</div>
<div>${esc(p.description || "Линия «" + p.style + "». Материал — " + p.material + ". Сочетайте с вещами из подборки ниже.")}</div>
<label>Цвет<select id="variant">${options(p.colors)}</select></label>
<div class="row">Размер ${link("size-finder", "Определить размер →", "end")}</div>
<div class="row">${Object.keys(p.stock)
    .map(
      (s, i) =>
        '<button class="sz" ' +
        (!p.stock[s] ? "disabled" : "") +
        ' onclick="choose(' +
        i +
        ')">' +
        esc(s) +
        "</button>",
    )
    .join("")}</div><span id="stock"></span>
<button class="primary" id="buy" ${sizes.length ? "" : "disabled"}>В корзину</button>
<div class="row">${btn("В избранное", "toggleList('wish'," + p.id + ")")}${btn("Сравнить", "toggleList('compare'," + p.id + ")")}${link("compare", "К сравнению →")}</div></div></div>
<h2>Отзывы (${p.reviews.length})</h2>${p.reviews.map((r) => "<p>★ " + r.stars + " · " + esc(r.text) + "</p>").join("")}
<form id="review" class="row"><select>${options([5, 4, 3, 2, 1])}</select><input required maxlength="600" placeholder="Ваш отзыв"><button>Отправить</button></form>
${section(
  "Похожие товары",
  products.filter((x) => x !== p && category(p) === category(x)),
)}`;
  window.choose = (i) => {
    const size = Object.keys(p.stock)[i];
    document
      .querySelectorAll(".sz")
      .forEach((el, j) => el.classList.toggle("active", i === j));
    $("#stock").textContent = "В наличии · " + p.stock[size] + " шт.";
    $("#buy").onclick = () =>
      addSet([{ id: p.id, size, color: $("#variant").value }]);
  };
  if (sizes.length) choose(Object.keys(p.stock).indexOf(sizes[0]));
  else $("#stock").textContent = "Нет в наличии";
  $("#review").onsubmit = (e) => {
    e.preventDefault();
    p.reviews.unshift({ stars: +e.target[0].value, text: e.target[1].value });
    save();
    product();
    toast("Отзыв добавлен");
  };
}
function zoom(i) {
  const p = find(params.get("id") || 1);
  $("#large").src = i > 2 ? p.angles[i - 3] : p.photo;
  if (i > 2) i = 0;
  $("#large").style.transform = i ? "scale(1.75)" : "none";
  $("#large").style.transformOrigin = i === 1 ? "center top" : "center bottom";
}
function listPage(k, title) {
  main.innerHTML =
    "<h1>" + title + "</h1>" + cards(me[k].map(find).filter(Boolean));
}
function comparison() {
  const a = me.compare.map(find).filter(Boolean);
  main.innerHTML =
    "<h1>Сравнение</h1>" +
    (a.length
      ? '<div class="scroll"><table>' +
        ["Товар", "Цена", "Материал", "Размеры", ""]
          .map(
            (t, i) =>
              "<tr><th>" +
              t +
              "</th>" +
              a
                .map(
                  (p) =>
                    "<td>" +
                    [
                      '<a href="' +
                        url(p) +
                        '">' +
                        picture(p) +
                        esc(p.name) +
                        "</a>",
                      money(price(p)),
                      esc(p.material),
                      esc(available(p).join(", ")),
                      btn("Убрать", "toggleList('compare'," + p.id + ")"),
                    ][i] +
                    "</td>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        "</table></div>"
      : empty);
}
