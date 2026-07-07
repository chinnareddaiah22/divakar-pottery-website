(() => {
  "use strict";

  const cfg = window.APP_CONFIG;
  const configured = cfg.SUPABASE_URL.startsWith("https://") &&
    !cfg.SUPABASE_URL.includes("PASTE_") &&
    !cfg.SUPABASE_ANON_KEY.includes("PASTE_");

  const sb = configured
    ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY)
    : null;

  const fallbackProducts = [
    {id:1,name:"Personalized Pot with Stand",category:"Cooking",price:950,description:"Custom name engraving available",image_url:"assets/pot-with-stand.png",in_stock:true,customizable:true,sort_order:1},
    {id:2,name:"Custom Family Bowls",category:"Serveware",price:699,description:"Add one to three names",image_url:"assets/custom-bowls.png",in_stock:true,customizable:true,sort_order:2},
    {id:3,name:"Name Engraved Cooking Pot",category:"Cooking",price:650,description:"Lidded earthen pot for traditional cooking",image_url:"assets/cooking-pot.png",in_stock:true,customizable:true,sort_order:3},
    {id:4,name:"Personalized Water Pot",category:"Water Pots",price:850,description:"Large clay water pot with custom name",image_url:"assets/water-pot.png",in_stock:true,customizable:true,sort_order:4},
    {id:5,name:"Festival Diya Set",category:"Decor",price:799,description:"Personalized festive diya collection",image_url:"assets/diya-set.png",in_stock:true,customizable:true,sort_order:5},
    {id:6,name:"Custom Pottery Gift Set",category:"Custom",price:1499,description:"Gift set for weddings and functions",image_url:"assets/gift-set.png",in_stock:true,customizable:true,sort_order:6}
  ];

  let products = [];
  let activeCategory = "All";
  let cart = JSON.parse(localStorage.getItem("divakarCart") || "[]");

  const el = id => document.getElementById(id);
  const money = value => "₹" + Number(value).toLocaleString("en-IN");

  function showStatus(target, message, error=false) {
    target.textContent = message;
    target.classList.add("show");
    target.classList.toggle("error", error);
  }

  function hideStatus(target) {
    target.classList.remove("show", "error");
    target.textContent = "";
  }

  function toast(message) {
    const box = el("toast");
    box.textContent = message;
    box.classList.add("show");
    setTimeout(() => box.classList.remove("show"), 1800);
  }

  async function loadProducts() {
    const status = el("productStatus");
    showStatus(status, configured ? "Loading products…" : "Database is not configured. Showing demo products.");

    if (!configured) {
      products = fallbackProducts;
      renderProducts();
      return;
    }

    const { data, error } = await sb
      .from("products")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      console.error(error);
      products = fallbackProducts;
      showStatus(status, "Database loading failed. Showing demo products.", true);
    } else {
      products = data || [];
      hideStatus(status);
    }
    syncCartPrices();
    renderProducts();
    renderCart();
  }

  function renderProducts() {
    const list = products.filter(p => activeCategory === "All" || p.category === activeCategory);
    el("productGrid").innerHTML = list.map(p => `
      <article class="product-card">
        <div class="image-wrap">
          <img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.name)}">
          <span class="stock ${p.in_stock ? "" : "out"}">${p.in_stock ? "In Stock" : "Out of Stock"}</span>
        </div>
        <div class="card-body">
          <div class="eyebrow">${escapeHtml(p.category)}</div>
          <h3>${escapeHtml(p.name)}</h3>
          <p>${escapeHtml(p.description || "")}</p>
          ${p.customizable ? '<div class="custom-pill">✦ Name Customization Available</div>' : ""}
          <div class="price-row">
            <strong>${money(p.price)}</strong>
            <button class="add-btn" data-add-id="${p.id}" ${p.in_stock ? "" : "disabled"}>
              ${p.in_stock ? "Add" : "Unavailable"}
            </button>
          </div>
        </div>
      </article>
    `).join("");

    document.querySelectorAll("[data-add-id]").forEach(btn => {
      btn.addEventListener("click", () => addToCart(Number(btn.dataset.addId)));
    });
  }

  function addToCart(id) {
    const product = products.find(p => Number(p.id) === id);
    if (!product || !product.in_stock) return;

    const item = cart.find(x => Number(x.id) === id);
    if (item) item.qty += 1;
    else cart.push({id:product.id,name:product.name,price:Number(product.price),qty:1});
    saveCart();
    renderCart();
    toast(product.name + " added to cart");
  }

  function saveCart() {
    localStorage.setItem("divakarCart", JSON.stringify(cart));
  }

  function syncCartPrices() {
    cart.forEach(item => {
      const p = products.find(x => Number(x.id) === Number(item.id));
      if (p) {
        item.price = Number(p.price);
        item.name = p.name;
      }
    });
    saveCart();
  }

  function renderCart() {
    syncCartPrices();
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    el("cartCount").textContent = count;
    el("cartTotalItems").textContent = count;
    el("cartTotalAmount").textContent = money(total);

    if (!cart.length) {
      el("cartItems").innerHTML = '<div class="empty-cart">Your cart is empty.<br>Add a product to continue.</div>';
      return;
    }

    el("cartItems").innerHTML = cart.map(item => {
      const product = products.find(p => Number(p.id) === Number(item.id));
      const unavailable = product && !product.in_stock;
      return `
        <div class="cart-item">
          <div>
            <h4>${escapeHtml(item.name)}</h4>
            <small>${money(item.price)} each ${unavailable ? "• Out of Stock" : ""}</small>
            <div class="qty-row">
              <button class="qty-btn" data-qty-id="${item.id}" data-change="-1">−</button>
              <strong>${item.qty}</strong>
              <button class="qty-btn" data-qty-id="${item.id}" data-change="1" ${unavailable ? "disabled" : ""}>+</button>
            </div>
            <button class="remove-btn" data-remove-id="${item.id}">Remove</button>
          </div>
          <strong>${money(item.price * item.qty)}</strong>
        </div>`;
    }).join("");

    document.querySelectorAll("[data-qty-id]").forEach(btn => {
      btn.addEventListener("click", () => changeQty(Number(btn.dataset.qtyId), Number(btn.dataset.change)));
    });
    document.querySelectorAll("[data-remove-id]").forEach(btn => {
      btn.addEventListener("click", () => removeItem(Number(btn.dataset.removeId)));
    });
  }

  function changeQty(id, change) {
    const item = cart.find(x => Number(x.id) === id);
    if (!item) return;
    const product = products.find(p => Number(p.id) === id);
    if (change > 0 && product && !product.in_stock) return;
    item.qty += change;
    if (item.qty <= 0) cart = cart.filter(x => Number(x.id) !== id);
    saveCart();
    renderCart();
  }

  function removeItem(id) {
    cart = cart.filter(x => Number(x.id) !== id);
    saveCart();
    renderCart();
  }

  function openCart() {
    renderCart();
    el("cartDrawer").classList.add("open");
    el("cartOverlay").classList.add("show");
    document.body.style.overflow = "hidden";
  }

  function closeCart() {
    el("cartDrawer").classList.remove("open");
    el("cartOverlay").classList.remove("show");
    document.body.style.overflow = "";
  }

  function checkout() {
    if (!cart.length) return alert("Your cart is empty.");

    const unavailable = cart.filter(item => {
      const p = products.find(x => Number(x.id) === Number(item.id));
      return p && !p.in_stock;
    });
    if (unavailable.length) {
      return alert("Remove out-of-stock products: " + unavailable.map(x => x.name).join(", "));
    }

    const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    let message = "Hello Divakar Pot Maker, I want to order:\n\n";
    cart.forEach((item, index) => {
      message += `${index + 1}. ${item.name} - Qty: ${item.qty} - ${money(item.price * item.qty)}\n`;
    });
    message += `\nTotal: ${money(total)}\n\nPlease confirm delivery charge and availability.`;
    window.open(`https://wa.me/${cfg.WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  }

  function customOrder() {
    const message = "Hello Divakar Pot Maker, I want to customize a clay pot with a name.";
    window.open(`https://wa.me/${cfg.WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, "_blank", "noopener");
  }

  function haversine(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2-lat1) * Math.PI/180;
    const dLon = (lon2-lon1) * Math.PI/180;
    const a = Math.sin(dLat/2)**2 +
      Math.cos(lat1*Math.PI/180) * Math.cos(lat2*Math.PI/180) *
      Math.sin(dLon/2)**2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  }

  function checkDelivery() {
    const box = el("distanceResult");
    if (!navigator.geolocation) {
      box.textContent = "Location access is not supported in this browser.";
      return;
    }
    box.textContent = "Checking your location…";
    navigator.geolocation.getCurrentPosition(position => {
      const km = haversine(
        position.coords.latitude,
        position.coords.longitude,
        cfg.WORKSHOP_LAT,
        cfg.WORKSHOP_LNG
      );
      if (km <= cfg.DELIVERY_RADIUS_KM) {
        box.innerHTML = `✅ Delivery available. Approximate distance: <strong>${km.toFixed(1)} km</strong>.`;
        box.style.background = "#eaf7ee";
        box.style.color = "#2f7d4a";
      } else {
        box.innerHTML = `❌ Outside the normal ${cfg.DELIVERY_RADIUS_KM} km area. Approximate distance: <strong>${km.toFixed(1)} km</strong>. Contact us for special delivery.`;
        box.style.background = "#fde8e8";
        box.style.color = "#b42318";
      }
    }, () => {
      box.textContent = "Location permission was not available. Send your village/location through WhatsApp.";
    }, {enableHighAccuracy:true, timeout:10000});
  }

  async function ownerLogin() {
    const status = el("ownerStatus");
    if (!configured) return showStatus(status, "First configure Supabase in js/config.js.", true);

    const email = el("ownerEmail").value.trim();
    const password = el("ownerPassword").value;
    if (!email || !password) return showStatus(status, "Enter owner email and password.", true);

    showStatus(status, "Logging in…");
    const { error } = await sb.auth.signInWithPassword({email, password});
    if (error) return showStatus(status, error.message, true);
    hideStatus(status);
    await refreshOwnerState();
  }

  async function ownerLogout() {
    if (sb) await sb.auth.signOut();
    await refreshOwnerState();
  }

  async function refreshOwnerState() {
    if (!configured) return;
    const { data: { session } } = await sb.auth.getSession();
    const loggedIn = Boolean(session);
    el("ownerLoginBox").style.display = loggedIn ? "none" : "flex";
    el("ownerPanel").classList.toggle("show", loggedIn);

    if (loggedIn) {
      el("ownerIdentity").textContent = session.user.email;
      renderEditor();
    } else {
      el("productEditor").innerHTML = "";
    }
  }

  function renderEditor() {
    el("productEditor").innerHTML = products.map(p => `
      <div class="editor-row">
        <strong>${escapeHtml(p.name)}</strong>
        <input id="edit-price-${p.id}" type="number" min="0" value="${Number(p.price)}">
        <select id="edit-stock-${p.id}">
          <option value="true" ${p.in_stock ? "selected" : ""}>In Stock</option>
          <option value="false" ${!p.in_stock ? "selected" : ""}>Out of Stock</option>
        </select>
        <button class="save-btn" data-save-id="${p.id}">Save</button>
      </div>
    `).join("");

    document.querySelectorAll("[data-save-id]").forEach(btn => {
      btn.addEventListener("click", () => saveProduct(Number(btn.dataset.saveId)));
    });
  }

  async function saveProduct(id) {
    const status = el("ownerStatus");
    const price = Number(el(`edit-price-${id}`).value);
    const inStock = el(`edit-stock-${id}`).value === "true";
    showStatus(status, "Saving…");

    const { data, error } = await sb
      .from("products")
      .update({price, in_stock:inStock})
      .eq("id", id)
      .select()
      .single();

    if (error) return showStatus(status, error.message, true);

    const index = products.findIndex(p => Number(p.id) === id);
    if (index >= 0) products[index] = data;
    hideStatus(status);
    renderProducts();
    renderCart();
    renderEditor();
    toast("Product updated");
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"
    })[char]);
  }

  document.addEventListener("DOMContentLoaded", async () => {
    document.querySelectorAll(".filter-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        activeCategory = btn.dataset.category;
        renderProducts();
      });
    });

    el("openCartBtn").addEventListener("click", openCart);
    el("closeCartBtn").addEventListener("click", closeCart);
    el("cartOverlay").addEventListener("click", closeCart);
    el("clearCartBtn").addEventListener("click", () => {
      if (cart.length && confirm("Clear all products from the cart?")) {
        cart = [];
        saveCart();
        renderCart();
      }
    });
    el("checkoutBtn").addEventListener("click", checkout);
    el("customOrderBtn").addEventListener("click", customOrder);
    el("checkDeliveryBtn").addEventListener("click", checkDelivery);
    el("ownerLoginBtn").addEventListener("click", ownerLogin);
    el("ownerLogoutBtn").addEventListener("click", ownerLogout);

    await loadProducts();
    renderCart();
    await refreshOwnerState();

    if (configured) {
      sb.auth.onAuthStateChange(() => refreshOwnerState());
    }
  });
})();
