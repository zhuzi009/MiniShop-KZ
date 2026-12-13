// Маршрутизация по имени открытого файла.
function render() {
  const routes = {
    index: home,
    catalog,
    product,
    wishlist: () => listPage("wish", "Избранное"),
    compare: comparison,
  };
  if (routes[page]) routes[page]();
  else if (["cart", "checkout"].includes(page)) shopping();
  else if (page === "account") account();
  else if (location.pathname.includes("/admin/")) admin();
  else extras();
  document.title = ($("h1")?.innerText || "Магазин") + " · MiniShop";
}
render();
