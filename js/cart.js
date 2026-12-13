// Остаток размера общий для всех цветов. Проверяем весь комплект до записи.
function enough(items) {
  const used = {};
  return items.every((x) => {
    const p = find(x.id),
      k = JSON.stringify([x.id, x.size]);
    used[k] = (used[k] || 0) + x.qty;
    return p && p.colors.includes(x.color) && used[k] <= p.stock[x.size];
  });
}
function addSet(items) {
  const next = structuredClone(me.cart);
  for (const x of items) {
    const row = next.find(
      (y) => y.id === x.id && y.size === x.size && y.color === x.color,
    );
    if (row) row.qty++;
    else next.push({ ...x, qty: 1 });
  }
  if (!enough(next)) return toast("Недостаточно товара выбранного размера");
  me.cart = next;
  save();
  header();
  toast("Добавлено в корзину");
}
function change(i, d) {
  const x = me.cart[i];
  if (d > 0) {
    addSet([x]);
    return shopping();
  }
  if (!d || --x.qty === 0) me.cart.splice(i, 1);
  save();
  header();
  shopping();
}

function totals(spend = false) {
  const sum = me.cart.reduce((a, x) => a + price(find(x.id)) * x.qty, 0);
  const discount = me.promo ? Math.round(sum * 0.1) : 0;
  const points = spend ? Math.min(user?.points || 0, sum - discount) : 0;
  const total = sum - discount - points;
  return { sum, discount, points, total, earn: Math.floor(total * 0.05) };
}
function bill() {
  const { sum, discount, points, total, earn } = totals($("#spend")?.checked);
  $("#bill").innerHTML = [
    ["Товары", money(sum)],
    ["Промокод", "− " + money(discount)],
    ["Баллы", "− " + money(points)],
    ["К оплате", money(total)],
    ["Бонусы за покупку", user ? "+" + earn : "Войдите в профиль"],
  ]
    .map(
      ([k, v]) =>
        '<div class="row" style="margin:16px 0">' +
        k +
        '<b class="end">' +
        v +
        "</b></div>",
    )
    .join("");
}
function shopping() {
  const checkout = page === "checkout";
  me.cart = me.cart.filter((x) => find(x.id));
  main.innerHTML =
    "<h1>" + (checkout ? "Оформление заказа" : "Корзина") + "</h1>";
  if (!me.cart.length) {
    main.innerHTML += empty;
    return;
  }
  const rows = me.cart
    .map((x, i) => {
      const p = find(x.id);
      return `<div class="panel row"><a href="${url(p)}">${picture(p)}</a><div><b>${esc(p.name)}</b><br>${esc(x.size + " · " + x.color)}<br>${money(price(p) * x.qty)}</div><div class="row end">${btn("−", "change(" + i + ",-1)")}${x.qty}${btn("+", "change(" + i + ",1)")}${btn("Удалить", "change(" + i + ",0)", "plain")}</div></div>`;
    })
    .join("");
  const form = `<form class="stack panel" id="order"><h3>Данные получателя</h3>
<label>Имя<input name="name" required minlength="2" value="${esc(user?.name)}"></label>
<label>Телефон<input type="tel" name="phone" required placeholder="+7 700 123 45 67" value="${esc(user?.phone)}"></label>
<label>Адрес доставки<input list="addresses" name="address" required minlength="5" value="${esc(user?.addresses[0])}"></label><datalist id="addresses">${options(user?.addresses || [])}</datalist>
<label>Комментарий<textarea name="comment" maxlength="500"></textarea></label>
<label>Способ оплаты<select name="payment">${options(["Kaspi", "Банковская карта", "При получении"])}</select></label><small>Учебный заказ, деньги не списываются.</small></form>`;
  main.innerHTML += `<div class="split"><div class="stack">${checkout ? form : rows}</div><div class="panel stack"><h3>Ваш заказ</h3>
${checkout ? me.cart.map((x) => esc(find(x.id).name + " · " + x.size + " × " + x.qty)).join("<br>") + (user ? '<label class="row"><input type="checkbox" id="spend" onchange="bill()">Списать баллы (' + user.points + ")</label>" : link("account", "Войти для получения бонусов")) : '<form class="row" id="promo"><input style="flex:1" placeholder="Промокод" value="' + (me.promo ? "MINI10" : "") + '"><button>Применить</button></form>'}
<div id="bill"></div>${checkout ? '<button class="primary" form="order">Подтвердить заказ</button>' : link("checkout", "Оформить заказ", "btn primary")}</div></div>`;
  bill();
  if (checkout) $("#order").onsubmit = placeOrder;
  else
    $("#promo").onsubmit = (e) => {
      e.preventDefault();
      me.promo = e.target[0].value.trim().toUpperCase() === "MINI10";
      save();
      bill();
      toast(me.promo ? "Скидка 10% применена" : "Промокод не применён");
    };
}
function placeOrder(e) {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  if (data.name.trim().length < 2 || data.address.trim().length < 5)
    return toast("Проверьте имя и адрес");
  if (!/^(\+7|8)\d{10}$/.test(data.phone.replace(/[\s()-]/g, "")))
    return toast("Введите номер в формате +7 700 123 45 67");
  if (!enough(me.cart)) return toast("Изменились остатки. Проверьте корзину");
  const order = {
    ...data,
    ...totals($("#spend")?.checked),
    id: db.orders.length + 1,
    date: Date.now(),
    uid: user?.id,
    status: statuses[0],
    items: me.cart.map((x) => ({
      ...x,
      name: find(x.id).name,
      price: price(find(x.id)),
    })),
  };
  for (const x of me.cart) find(x.id).stock[x.size] -= x.qty;
  if (user) {
    user.points += order.earn - order.points;
    user.phone = data.phone;
    user.addresses = [...new Set([data.address, ...user.addresses])];
  }
  db.orders.unshift(order);
  me.notes.unshift("Заказ №" + order.id + " оформлен");
  me.cart = [];
  me.promo = false;
  if (!save()) return location.reload();
  header();
  main.innerHTML =
    "<h1>Заказ оформлен</h1><p>№" +
    order.id +
    " · " +
    money(order.total) +
    " · " +
    order.payment +
    "</p>" +
    link(
      user ? "account" : "catalog",
      user ? "Мои заказы" : "Вернуться в каталог",
      "btn primary",
    );
  scrollTo(0, 0);
}
