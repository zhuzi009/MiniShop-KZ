// Интеграционная проверка в новом профиле без изменения данных пользователя.
const { chromium } = require("playwright");
const fs = require("fs"),
  assert = require("node:assert/strict");
const path = require("path"),
  { pathToFileURL } = require("url");
async function test() {
  const b = await chromium.launch(
    fs.existsSync(chromium.executablePath()) ? {} : { channel: "chrome" },
  );
  try {
    const t = await b.newPage(),
      errors = [];
    t.setDefaultTimeout(5000);
    t.on("pageerror", (e) => errors.push(e.message));
    const go = (p) =>
      t.goto(pathToFileURL(path.resolve(__dirname, "..", p + ".html")).href);
    const submit = async (s) => {
      await Promise.all([t.waitForNavigation(), t.click(s)]);
    };
    const sign = async (name, pass) => {
      await t.fill("[name=email]", name + "@minishop.kz");
      await t.fill("[name=pass]", pass);
      await submit("#login .primary");
    };
    await go("catalog");
    await t.selectOption("#cat", "Обувь");
    assert.equal(await t.locator(".card").count(), 5);
    await go("product");
    await t.click("#buy");
    await go("account");
    await t.click("#login .plain");
    await t.fill("main [name=name]", "Тест");
    await sign("test", "test123");
    await go("admin/orders");
    assert.match(await t.innerText("main"), /ограничен/);
    await go("cart");
    await t.fill("#promo input", "MINI10");
    await t.click("#promo button");
    await go("checkout");
    await t.fill("[name=phone]", "+7 777 123 45 67");
    await t.fill("[name=address]", "Астана, дом 10");
    await t.click("[form=order]");
    assert.equal(await t.innerText("h1"), "Заказ оформлен");
    assert.deepEqual(
      await t.evaluate(() => [
        user.points,
        me.cart.length,
        find(1).stock.XS,
        db.orders[0].total,
      ]),
      [1295, 0, 2, 25913],
    );
    await go("account");
    await t.click("#refund button");
    await submit(".heading button");
    await go("admin/dashboard");
    await sign("admin", "admin123");
    await go("admin/orders");
    await t.locator("td select").first().selectOption("Принят");
    await t.locator("td button").first().click();
    await t.selectOption("dialog select", "Одобрено");
    await go("admin/products");
    await t.click("#manage .primary");
    for (const [name, value] of Object.entries({
      name: "Тест",
      brand: "Бренд",
      price: "1000",
      material: "Хлопок",
    }))
      await t.fill("dialog [name=" + name + "]", value);
    await t.setInputFiles("#file", path.resolve(__dirname, "../img/1.jpg"));
    await t.click("#editor button");
    await t.waitForSelector("dialog", { state: "hidden" });
    assert.equal(
      await t.evaluate(() => products.at(-1).photo.startsWith("data:image")),
      true,
    );
    t.on("dialog", (d) => d.accept());
    await t.locator("td .plain").last().click();
    await go("account");
    await submit(".heading button");
    await go("account");
    await sign("test", "test123");
    assert.equal(await t.evaluate(() => me.notes.length), 3);
    await go("outfit-builder");
    for (const s of await t.locator(".item").all())
      await s.selectOption({ index: 1 });
    await t.click("#all");
    assert.equal(await t.evaluate(() => me.cart.length), 4);
    await go("checkout");
    await t.check("#spend");
    assert.equal(await t.evaluate(() => totals(true).points), 1295);
    await t.click("[form=order]");
    await go("stylist");
    assert.ok(
      await t.evaluate(
        () =>
          recommend("свидание до 30 000").best.reduce(
            (a, p) => a + price(p),
            0,
          ) <= 30000,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      "OK: catalog, registration, role, checkout, stock, rewards, returns, admin, notifications, outfit, stylist",
    );
  } finally {
    await b.close();
  }
}
test();
