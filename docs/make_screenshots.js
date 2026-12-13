const { chromium } = require("playwright"),
  fs = require("fs"),
  path = require("path"),
  { pathToFileURL } = require("url");
process.chdir(path.join(__dirname, ".."));
const names =
  "structure home catalog product cart checkout account wishlist_compare ai_stylist outfit_builder size_finder admin_dashboard admin_products admin_orders admin_stats admin_users support compare code search dark".split(
    " ",
  );
const pages =
  "index index catalog product cart checkout account wishlist stylist outfit-builder size-finder admin/dashboard admin/products admin/orders admin/stats admin/users support compare index catalog index".split(
    " ",
  );
async function run() {
  const b = await chromium.launch(
    fs.existsSync(chromium.executablePath()) ? {} : { channel: "chrome" },
  );
  try {
    for (const [i, p] of pages.entries()) {
      const n = i + 1;
      if (process.argv[2] && !process.argv.slice(2).includes(String(n))) continue;
      const t = await b.newPage();
      t.on("pageerror", (err) => {
        console.error(n, err.message);
        process.exitCode = 1;
      });
      await t.goto(pathToFileURL(path.resolve("index.html")).href);
      await t.evaluate((n) => {
        db.session = n >= 12 && n <= 16 ? 1 : 2;
        db.dark = n === 21;
        const u = db.users[1];
        Object.assign(u, {
          cart: [
            { id: 1, size: "M", color: "Бежевый", qty: 1 },
            { id: 2, size: "38", color: "Белый", qty: 1 },
          ],
          wish: [1, 2, 3, 4],
          compare: [1, 2, 3],
          recent: [3, 5, 8],
          promo: true,
        });
        save();
      }, n);
      await t.goto(
        pathToFileURL(path.resolve(p + ".html")).href + (n === 4 ? "?id=1" : ""),
      );
      if (n === 1 || n === 19) {
        const tree = fs
          .readdirSync(".")
          .filter((f) => !["node_modules", "MiniShop.zip"].includes(f))
          .map(
            (f) =>
              "├─ " +
              f +
              (fs.statSync(f).isDirectory()
                ? "/   " + fs.readdirSync(f).join("   ")
                : ""),
          )
          .join("\n");
        const code =
          n === 1
            ? tree
            : fs
                .readFileSync("js/cart.js", "utf8")
                .split("\n")
                .slice(0, 28)
                .join("\n");
        await t.evaluate(
          ({ code, n }) => {
            main.innerHTML =
              "<h1>MiniShop / " +
              (n === 1 ? "Структура проекта" : "js/cart.js") +
              '</h1><pre style="background:#25212a;color:#fff;padding:24px;border-radius:16px;white-space:pre-wrap;font:16px/1.45 monospace"></pre>';
            $("pre").textContent = code;
          },
          { code, n },
        );
      }
      if (n === 9 || n === 17) {
        await t.fill(
          "main input",
          n === 9
            ? "Подбери образ на свидание до 30 000 ₸"
            : "Как применить промокод?",
        );
        await t.press("main input", "Enter");
      }
      if (n === 10)
        await t.evaluate(() => {
          document.querySelectorAll("main select.item").forEach((s) => {
            s.selectedIndex = 1;
            s.dispatchEvent(new Event("change"));
          });
        });
      if (n === 11) await t.click("main button[type=submit]");
      if (n === 20) await t.fill(".search input", "Mango");
      await t.waitForLoadState("networkidle");
      for (const [width, height] of [
        [1440, 900],
        [390, 844],
      ]) {
        await t.setViewportSize({ width, height });
        await t.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map((im) => im.decode()));
        });
        await t.waitForTimeout(180);
        if (
          await t.evaluate(
            () => document.documentElement.scrollWidth > innerWidth,
          )
        )
          console.error("overflow", n, width);
        await t.screenshot({
          path:
            "docs/screenshots/" +
            String(n).padStart(2, "0") +
            "_" +
            names[i] +
            (width === 390 ? "_mobile" : "") +
            ".png",
        });
      }
      await t.close();
    }
  } finally {
    await b.close();
  }
}
run();
