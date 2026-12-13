// Проверка роли при каждом открытии раздела управления.
const adminPages = {
  dashboard: "Обзор",
  products: "Товары",
  orders: "Заказы",
  users: "Пользователи",
  stats: "Статистика",
};
function admin() {
  if (!user) return login();
  if (user.role !== "admin") {
    main.innerHTML = "<h1>Доступ ограничен</h1>" + btn("Выйти", "logout()");
    return;
  }
  main.innerHTML =
    '<div class="row">' +
    Object.entries(adminPages)
      .map(([k, v]) => link("admin/" + k, v, page === k ? "btn active" : "btn"))
      .join("") +
    btn("Выйти", "logout()", "plain end") +
    '</div><div class="heading"><h1>' +
    adminPages[page] +
    '</h1></div><div id="manage"></div>';
  if (page === "orders") ordersTable();
  if (page === "products") productTable();
  if (page === "users")
    table(
      ["Имя", "Почта", "Баллы", "Доступ"],
      db.users.map((u) => [
        esc(u.name),
        esc(u.email),
        u.points,
        u.role === "admin"
          ? "Администратор"
          : btn(
              u.blocked ? "Разблокировать" : "Заблокировать",
              "block(" + u.id + ")",
            ),
      ]),
    );
  if (["stats", "dashboard"].includes(page)) stats();
}
function table(head, rows, prefix = "") {
  $("#manage").innerHTML =
    prefix +
    '<div class="scroll"><table><tr>' +
    head.map((x) => "<th>" + x + "</th>").join("") +
    "</tr>" +
    rows
      .map(
        (r) => "<tr>" + r.map((v) => "<td>" + v + "</td>").join("") + "</tr>",
      )
      .join("") +
    "</table></div>";
}
function block(id) {
  const u = db.users.find((x) => x.id === id);
  u.blocked = !u.blocked;
  save();
  admin();
}
function ordersTable(filter = "Все") {
  table(
    ["Заказ", "Дата", "Покупатель", "Итого", "Статус", "Состав"],
    db.orders
      .filter((o) => filter === "Все" || o.status === filter)
      .map((o) => [
        o.id,
        dateText(o),
        esc(o.name),
        money(o.total),
        '<select onchange="updateOrder(' +
          o.id +
          ',this.value)">' +
          options(statuses, o.status) +
          "</select>",
        btn(o.request ? "Возврат" : "Подробнее", "orderPopup(" + o.id + ")"),
      ]),
    '<select id="statusFilter" onchange="ordersTable(this.value)">' +
      options(["Все", ...statuses], filter) +
      "</select>",
  );
}
function orderPopup(id) {
  const o = db.orders.find((x) => x.id === id);
  popup(
    "<h2>Заказ №" +
      id +
      "</h2>" +
      orderInfo(o) +
      (o.request
        ? '<select onchange="updateOrder(' +
          id +
          ',this.value,true);modal.close()">' +
          options(
            ["На рассмотрении", "Одобрено", "Отклонено"],
            o.request.status,
          ) +
          "</select>"
        : ""),
  );
}
function updateOrder(id, status, refund = false) {
  const o = db.orders.find((x) => x.id === id),
    u = db.users.find((x) => x.id === o.uid);
  if (refund) o.request.status = status;
  else o.status = status;
  if (u)
    (u.notes ??= []).unshift(
      (refund ? "Возврат по заказу" : "Заказ") + " №" + id + " · " + status,
    );
  save();
  ordersTable($("#statusFilter").value);
  toast("Статус обновлён");
}
function productTable() {
  table(
    ["Фото", "Товар", "Цена", "Скидка", "Остаток", "Действия"],
    products.map((p) => [
      picture(p),
      esc(p.brand + " · " + p.name),
      money(price(p)),
      p.discount + "%",
      Object.values(p.stock).reduce((a, b) => a + b, 0),
      '<div class="row">' +
        btn("Изменить", "edit(" + p.id + ")") +
        btn("Удалить", "removeProduct(" + p.id + ")", "plain") +
        "</div>",
    ]),
    btn("+ Добавить товар", "edit()", "primary"),
  );
}
function removeProduct(id) {
  if (!confirm("Удалить товар из каталога?")) return;
  products.splice(
    products.findIndex((p) => p.id === id),
    1,
  );
  for (const u of [...db.users, db.guest]) {
    for (const k of ["wish", "compare", "recent"])
      u[k] = u[k]?.filter((i) => i !== id) || [];
    u.cart = u.cart?.filter((x) => x.id !== id) || [];
  }
  save();
  productTable();
}
function edit(id) {
  const p = find(id) || {
    id: Math.max(0, ...products.map((x) => x.id)) + 1,
    g: 0,
    colors: ["Белый"],
    stock: { S: 3, M: 4, L: 2 },
    discount: 0,
    rating: 5,
    reviews: [],
    photo: "img/5.jpg",
    style: "кэжуал",
  };
  const field = (key, label, value = p[key], attrs = "required") =>
    "<label>" +
    label +
    '<input name="' +
    key +
    '" value="' +
    esc(value) +
    '" ' +
    attrs +
    "></label>";
  popup(
    "<h2>" +
      (id ? "Изменить товар" : "Новый товар") +
      '</h2><form id="editor" class="stack">' +
      field("name", "Название") +
      field("brand", "Бренд") +
      '<label>Группа<select name="group">' +
      options(groups, groups[p.g]) +
      "</select></label>" +
      field("price", "Цена, ₸", p.price, 'required type="number" min="1"') +
      field(
        "discount",
        "Скидка, %",
        p.discount,
        'required type="number" min="0" max="99"',
      ) +
      field("material", "Материал") +
      field("style", "Стиль") +
      field("description", "Описание", p.description, "") +
      field("colors", "Цвета через запятую", p.colors.join(", ")) +
      field(
        "stock",
        "Размер и количество",
        Object.entries(p.stock)
          .map((x) => x.join(":"))
          .join(", "),
      ) +
      '<label>Фото и ракурсы до 1 МБ каждый<input multiple type="file" accept="image/png,image/jpeg,image/webp" id="file"></label><output></output><button class="primary">Сохранить</button></form>',
  );
  $("#editor").onsubmit = async (e) => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(e.target)),
      fail = (msg) => ($("output").textContent = msg);
    const pairs = v.stock.split(",").map((x) => x.trim().split(":"));
    if (
      pairs.some(
        ([s, n, ...rest]) =>
          !s || rest.length || !/^\d{1,5}$/.test(n?.trim() || ""),
      )
    )
      return fail("Пример заполнения S:3, M:2, L:0");
    const colors = v.colors
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);
    if (!colors.length) return fail("Укажите цвет");
    const files = [...$("#file").files];
    const gallery = [];
    let photo = p.photo;
    for (const file of files) {
      if (file.size > 1000000 || !/^image\/(png|jpeg|webp)$/.test(file.type))
        return fail("Выберите PNG, JPEG или WebP до 1 МБ");
      const src = await new Promise((resolve) => {
        const r = new FileReader();
        r.onload = () => resolve(r.result);
        r.readAsDataURL(file);
      });
      gallery.push(src);
    }
    const item = {
      ...p,
      ...v,
      photo: gallery[0] || photo,
      angles: gallery.length ? gallery.slice(1) : p.angles,
      price: +v.price,
      discount: +v.discount,
      g: groups.indexOf(v.group),
      colors,
      stock: Object.fromEntries(pairs.map(([s, n]) => [s.trim(), +n])),
    };
    if (id) products[products.indexOf(p)] = item;
    else products.push(item);
    if (!save()) {
      if (id) products[products.indexOf(item)] = p;
      else products.pop();
      return;
    }
    modal.close();
    productTable();
  };
}
function stats() {
  const orders = db.orders,
    sum = orders.reduce((a, o) => a + o.total, 0),
    top = new Map();
  const labels = [],
    data = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    labels.push(d.toLocaleDateString("ru-RU").slice(0, 5));
    data.push(
      orders
        .filter((o) => dateText(o) === d.toLocaleDateString("ru-RU"))
        .reduce((a, o) => a + o.total, 0),
    );
  }
  for (const o of orders)
    for (const x of o.items) top.set(x.name, (top.get(x.name) || 0) + x.qty);
  $("#manage").innerHTML =
    '<div class="grid">' +
    [
      ["Выручка", money(sum)],
      ["Заказы", orders.length],
      ["Средний чек", money(Math.round(sum / (orders.length || 1)))],
      ["Товары", products.length],
    ]
      .map(
        ([k, v]) =>
          '<div class="panel">' +
          k +
          '<h3 style="font-size:clamp(15px,2vw,26px)">' +
          v +
          "</h3></div>",
      )
      .join("") +
    '</div><br><div class="split"><div class="panel"><h3>Доход за 30 дней · ₸</h3><div style="height:300px"><canvas></canvas></div></div><div class="panel"><h3>Популярные товары</h3>' +
    [...top]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(
        ([n, q]) =>
          '<p class="row">' + esc(n) + '<b class="end">' + q + " шт.</b></p>",
      )
      .join("") +
    "</div></div>";
  function draw() {
    new Chart($("canvas"), {
      type: "bar",
      data: {
        labels,
        datasets: [{ data, backgroundColor: "#a03252", borderRadius: 5 }],
      },
      options: {
        animation: false,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
      },
    });
  }
  const script = document.createElement("script");
  script.onload = draw;
  script.onerror = () => {
    script.onerror = null;
    script.src = "js/chart.min.js";
  };
  script.src =
    location.protocol === "file:"
      ? "js/chart.min.js"
      : "https://cdn.jsdelivr.net/npm/chart.js@4.4.7/dist/chart.umd.min.js";
  document.head.append(script);
}
