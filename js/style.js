// Замените реализацию при подключении серверного AI API.
async function aiProvider(query) {
  return null;
}
function recommend(query) {
  const q = query.toLowerCase();
  const number = q.match(/(\d[\d\s]*)(тыс|к(?![а-я]))?/);
  const budget = number
    ? Number(number[1].replace(/\s/g, "")) * (number[2] ? 1000 : 1)
    : Infinity;
  const style =
    [
      ["свидан", "свидание"],
      ["романт", "свидание"],
      ["офис", "офис"],
      ["работ", "офис"],
      ["делов", "офис"],
      ["спорт", "спорт"],
      ["вечер", "вечер"],
      ["празд", "вечер"],
      ["лет", "лето"],
      ["кэж", "кэжуал"],
      ["повсед", "кэжуал"],
    ].find(([s]) => q.includes(s))?.[1] || "кэжуал";
  const norm = (s) => s.toLowerCase().replaceAll("ё", "е");
  const color = products
    .flatMap((p) => p.colors)
    .find((c) => norm(q).includes(norm(c).slice(0, -2)));
  const choices = [0, 1, 2, 4].map((g) =>
    products.filter(
      (p) => available(p).length && (p.g === g || (g === 4 && p.g === 3)),
    ),
  );
  // Выбираем наиболее подходящее сочетание, не превышая бюджет.
  let best = [],
    high = -1;
  function walk(i, set, total, score) {
    if (i === 4) {
      if (score > high) {
        best = set;
        high = score;
      }
      return;
    }
    for (const p of choices[i]) {
      if (total + price(p) > budget) continue;
      const dress = /платье|сарафан/i.test(p.name);
      walk(
        i + (dress ? 2 : 1),
        [...set, p],
        total + price(p),
        score +
          (dress ? 20 : 10) +
          (p.style === style ? 6 : 0) +
          (color && p.colors.includes(color) ? 4 : 0),
      );
    }
    walk(i + 1, set, total, score);
  }
  walk(0, [], 0, 0);
  return { best, style, color };
}
function extras() {
  if (page === "size-finder") return finder();
  if (page === "outfit-builder") return builder();
  const ai = page === "stylist",
    history = ai ? me.looks : me.chat;
  main.innerHTML = `<h1>${ai ? "AI-стилист" : "Поддержка"}</h1><div id="messages" class="stack"></div>
<form class="row panel" style="margin-top:20px" id="ask"><input required style="flex:1" placeholder="${ai ? "Образ на свидание до 30 000 ₸" : "Введите вопрос"}"><button class="primary">Отправить</button></form>`;
  function show() {
    $("#messages").innerHTML =
      history
        .map((m) => {
          const a = (m.ids || []).map(find).filter(Boolean);
          return (
            '<div class="end panel" style="background:var(--soft)">' +
            esc(m.q) +
            "</div><b>" +
            esc(m.answer) +
            "</b>" +
            (a.length
              ? cards(a) +
                '<div class="row"><h3>Итого · ' +
                money(a.reduce((s, p) => s + price(p), 0)) +
                "</h3>" +
                link("outfit-builder", "Примерить в конструкторе →").replace(
                  ".html",
                  ".html?ids=" +
                    a.map((p) => p.id).join(",") +
                    "&color=" +
                    encodeURIComponent(m.color || ""),
                ) +
                "</div>"
              : "")
          );
        })
        .join("") ||
      (ai
        ? "Напишите повод, стиль, цвет и бюджет. Я подберу вещи из каталога по этим условиям."
        : "Здравствуйте! Спросите меня о доставке, скидках, оплате или возврате.");
  }
  show();
  $("#ask").onsubmit = async (e) => {
    e.preventDefault();
    const q = e.target[0].value.trim();
    if (!q) return;
    if (ai) {
      const { best, style, color } = (await aiProvider(q)) || recommend(q);
      history.push({
        q,
        ids: best.map((p) => p.id),
        color,
        answer: best.length
          ? "Подборка · " + style + (color ? " · " + color : "")
          : "В этом бюджете нет товаров. Попробуйте увеличить сумму.",
      });
    } else
      history.push({
        q,
        answer:
          [
            [
              /возврат|вернуть/i,
              "Откройте «Мой кабинет» и выберите заказ в разделе возврата.",
            ],
            [/бонус|балл/i, "Начисляем 5% баллами после оформления."],
            [/скид|промо/i, "Введите MINI10 в корзине и нажмите «Применить»."],
            [
              /достав/i,
              "Доставляем по Казахстану. Укажите полный адрес при оформлении.",
            ],
            [/оплат/i, "Доступны Kaspi, карта и оплата при получении."],
          ].find(([r]) => r.test(q))?.[1] ||
          "Уточните тему вопроса. Могу помочь с доставкой, оплатой, промокодом или возвратом.",
      });
    save();
    show();
    e.target.reset();
    if (history.length > 1) $("#ask").scrollIntoView();
  };
}
function builder() {
  const ids = (params.get("ids") || "").split(",").map(Number);
  main.innerHTML =
    '<h1>Конструктор образа</h1><div class="grid">' +
    [0, 1, 2, 4]
      .map((g) => {
        const items = products.filter(
          (p) => (p.g === g || (g === 4 && p.g === 3)) && available(p).length,
        );
        return (
          '<div class="stack panel"><h3>' +
          groups[g] +
          '</h3><select class="item"><option value="">Выберите вещь</option>' +
          items
            .map(
              (p) =>
                '<option value="' +
                p.id +
                '" ' +
                (ids.includes(p.id) ? "selected" : "") +
                ">" +
                esc(p.name) +
                "</option>",
            )
            .join("") +
          '</select><div class="details stack"></div></div>'
        );
      })
      .join("") +
    '</div><div class="heading"><h3 id="cost"></h3><button class="primary" id="all">Всё в корзину</button></div>';
  const slots = [...document.querySelectorAll(".item")];
  for (const s of slots) {
    s.onchange = () => {
      const p = find(s.value);
      s.nextElementSibling.innerHTML = p
        ? '<img style="aspect-ratio:1/1" src="' +
          esc(p.photo) +
          '" alt=""><b>' +
          money(price(p)) +
          "</b><select>" +
          options(available(p)) +
          "</select><select>" +
          options(p.colors, params.get("color")) +
          "</select>"
        : "";
      $("#cost").textContent =
        "Итого · " +
        money(
          slots.reduce((sum, x) => sum + (x.value ? price(find(x.value)) : 0), 0),
        );
    };
    s.onchange();
  }
  $("#all").onclick = () => {
    const set = slots
      .filter((s) => s.value)
      .map((s) => {
        const [size, color] = s.nextElementSibling.querySelectorAll("select");
        return { id: +s.value, size: size.value, color: color.value };
      });
    if (set.length) addSet(set);
    else toast("Выберите вещи");
  };
}
function finder() {
  const rows = [
    ["XS", 82, 64, 90],
    ["S", 88, 70, 96],
    ["M", 94, 76, 102],
    ["L", 100, 82, 108],
    ["XL", 108, 90, 116],
  ];
  main.innerHTML =
    '<h1>Подбор размера</h1><div class="split"><form id="measure" class="panel stack">' +
    ["Рост, см", "Вес, кг", "Обхват груди, см", "Талия, см", "Бёдра, см"]
      .map(
        (s, i) =>
          "<label>" +
          s +
          '<input type="number" required min="20" max="250" value="' +
          [168, 60, 90, 72, 98][i] +
          '"></label>',
      )
      .join("") +
    '<button type="submit" class="primary">Подобрать размер</button></form><div><div id="answer" class="panel"></div><div class="scroll"><table><tr><th>Размер</th><th>Грудь</th><th>Талия</th><th>Бёдра</th></tr>' +
    rows
      .map((r) => "<tr>" + r.map((x) => "<td>" + x + "</td>").join("") + "</tr>")
      .join("") +
    "</table></div><p>В таблице указаны верхние границы в сантиметрах. Рекомендация ориентировочная.</p></div></div>";
  $("#measure").onsubmit = (e) => {
    e.preventDefault();
    const [h, w, ...v] = [...e.target.querySelectorAll("input")].map(
      (x) => +x.value,
    );
    const row = rows.find((r) => v.every((x, i) => x <= r[i + 1]));
    $("#answer").textContent = row
      ? "Ваш размер · " +
        row[0] +
        (h > 178 ? " · удлинённый крой" : h < 160 ? " · укороченный крой" : "") +
        (w > h - 95 ? " · свободная посадка" : "")
      : "Параметры превышают таблицу XL";
  };
  $("#measure").requestSubmit();
}
