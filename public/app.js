fetch("/site.json").then((r) => r.json()).then((site) => {
  document.title = site.name;
  document.getElementById("name").textContent = site.name;
  document.getElementById("tagline").textContent = site.tagline;
  document.getElementById("chat").href = "https://wa.me/" + String(site.whatsapp).replace(/\D/g, "");
  const list = document.getElementById("products");
  for (const p of site.products || []) {
    const card = document.createElement("article");
    card.className = "card";
    if (p.image) { const img = document.createElement("img"); img.src = p.image; img.alt = p.name; card.append(img); }
    const name = document.createElement("h3"); name.textContent = p.name;
    const price = document.createElement("div"); price.className = "price";
    const n = Number(String(p.price).replace(/,/g, ""));
    price.textContent = Number.isFinite(n) && p.price !== "" ? "₦" + n.toLocaleString("en-NG") : p.price;
    const text = document.createElement("p"); text.textContent = p.description || "";
    card.append(name, price, text);
    list.append(card);
  }
});
