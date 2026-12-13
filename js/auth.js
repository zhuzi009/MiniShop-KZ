// Демонстрационная авторизация. Роль регистрации всегда client.
function login(register = false) {
  main.innerHTML = `<div class="split"><div><h1>${register ? "Регистрация" : "Вход"}</h1><form class="panel stack" id="login">
${register ? '<label>Имя<input name="name" required minlength="2"></label>' : ""}
<label>Электронная почта<input required name="email" type="email"></label>
<label>Пароль<input required name="pass" type="password" minlength="6" placeholder="Минимум 6 символов"></label>
<button class="primary">${register ? "Создать аккаунт" : "Войти"}</button>${btn(register ? "У меня есть аккаунт" : "Зарегистрироваться", "login(" + !register + ")", "plain")}</form></div>
<div class="panel"><h3>Бонусы MiniShop</h3>Получайте 5% баллами с каждой покупки. Сохраняйте адреса и следите за доставкой.<p>Демо · aliya@minishop.kz / demo123</p></div></div>`;
  $("#login").onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    data.email = data.email.trim().toLowerCase();
    let u = db.users.find((x) => x.email === data.email);
    if (register) {
      if (u) return toast("Почта уже используется");
      if (data.name.trim().length < 2 || data.pass.trim().length < 6)
        return toast("Проверьте имя и пароль");
      u = {
        ...data,
        id: db.users.length + 1,
        role: "client",
        points: 0,
        addresses: [],
      };
      db.users.push(u);
    }
    if (!u || u.pass !== data.pass) return toast("Неверная почта или пароль");
    if (u.blocked) return toast("Аккаунт заблокирован");
    for (const key of ["wish", "recent", "compare"])
      u[key] = [...new Set([...me[key], ...(u[key] || [])])].slice(
        0,
        key === "compare" ? 4 : 1000,
      );
    if (me.cart.length) {
      u.cart = [...(u.cart || []), ...me.cart];
      u.promo = me.promo || u.promo;
    }
    db.guest = {};
    db.session = u.id;
    if (save())
      location.href =
        u.role === "admin" ? "admin/dashboard.html" : "account.html";
  };
}
function logout() {
  delete db.session;
  save();
  location.href = "index.html";
}
const dateText = (o) => new Date(o.date).toLocaleDateString("ru-RU");
function orderInfo(o) {
  return (
    '<div class="stack">' +
    o.items
      .map(
        (x) =>
          "<div>" +
          esc(x.name + " · " + x.size + " · " + x.color + " × " + x.qty) +
          " — " +
          money(x.price * x.qty) +
          "</div>",
      )
      .join("") +
    "<div>" +
    esc(
      [o.name, o.phone, o.address, o.payment, o.comment]
        .filter(Boolean)
        .join(" · "),
    ) +
    "</div>" +
    (o.request
      ? "<b>Возврат · " +
        esc(o.request.status) +
        "</b>" +
        esc(o.request.reason + " " + o.request.comment)
      : "") +
    "</div>"
  );
}
function account() {
  if (!user) return login();
  const orders = db.orders.filter((o) => o.uid === user.id);
  main.innerHTML = `<div class="heading"><h1>Мой кабинет</h1>${btn("Выйти", "logout()")}</div><div class="split">
<div class="stack"><div class="panel" style="background:var(--soft)"><h3>Бонусный баланс</h3><div class="big">${user.points.toLocaleString("ru-RU")} баллов</div>1 балл = 1 ₸ · Возвращаем 5% с покупок</div>
<form id="profile" class="panel stack"><h3>${esc(user.email)}</h3><label>Имя<input required minlength="2" value="${esc(user.name)}"></label>
<label>Адреса доставки · по одному в строке<textarea rows="3">${esc(user.addresses.join("\n"))}</textarea></label><button>Сохранить</button></form>
${user.role === "admin" ? link("admin/dashboard", "Панель администратора", "btn primary") : ""}${link("cart", "Перейти в корзину →")}</div>
<div class="stack"><h3>История заказов</h3>${orders.map((o) => `<details class="panel"><summary>№${o.id} от ${dateText(o)} · <b>${o.status}</b> · ${money(o.total)}</summary>${orderInfo(o)}</details>`).join("") || empty}</div></div>
<h2>Возврат товара</h2>${orders.some((o) => !o.request) ? '<form class="panel stack" id="refund"><label>Заказ<select>' + options(orders.filter((o) => !o.request).map((o) => o.id)) + "</select></label><label>Причина<select>" + options(["Не подошёл размер", "Дефект", "Другая причина"]) + '</select></label><textarea placeholder="Комментарий"></textarea><button>Отправить заявку</button></form>' : "Нет доступных заказов"}`;
  $("#profile").onsubmit = (e) => {
    e.preventDefault();
    user.name = e.target[0].value.trim();
    user.addresses = e.target[1].value
      .split("\n")
      .map((x) => x.trim())
      .filter(Boolean);
    save();
    toast("Профиль сохранён");
  };
  if ($("#refund"))
    $("#refund").onsubmit = (e) => {
      e.preventDefault();
      orders.find((o) => o.id == e.target[0].value).request = {
        reason: e.target[1].value,
        comment: e.target[2].value,
        status: "На рассмотрении",
      };
      save();
      account();
      toast("Заявка принята. Статус в деталях заказа");
    };
}
