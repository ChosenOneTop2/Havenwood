(function () {
  const root = document.documentElement;
  root.classList.add("js");

  const STORAGE_KEY = "havenwood-cart";
  const products = Array.isArray(window.HAVENWOOD_PRODUCTS) ? window.HAVENWOOD_PRODUCTS : [];
  const byId = new Map(products.map((product) => [product.id, product]));

  const header = document.querySelector("[data-header]");
  const nav = document.getElementById("site-nav");
  const navToggle = document.querySelector("[data-nav-toggle]");
  const cartCount = document.querySelector("[data-cart-count]");
  const toast = document.querySelector("[data-toast]");
  const newsForm = document.querySelector("[data-news-form]");
  const newsNote = document.querySelector("[data-news-note]");
  const year = document.querySelector("[data-year]");

  if (year) {
    year.textContent = String(new Date().getFullYear());
  }

  const money = (value) => "₦" + Number(value || 0).toLocaleString("en-NG");

  const readCart = () => {
    try {
      const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(raw)) return [];
      return raw
        .map((line) => ({ id: String(line.id || ""), qty: Math.max(1, Math.min(99, Number(line.qty) || 1)) }))
        .filter((line) => byId.has(line.id));
    } catch (error) {
      return [];
    }
  };

  const writeCart = (cart) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (error) {
      return;
    }
  };

  const countCart = (cart) => cart.reduce((total, line) => total + line.qty, 0);

  let cart = readCart();
  let toastTimer;

  const showToast = (message) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 2600);
  };

  const renderBadge = (bump) => {
    if (!cartCount) return;
    cartCount.textContent = String(countCart(cart));
    if (!bump) return;
    cartCount.classList.remove("is-bumped");
    void cartCount.offsetWidth;
    cartCount.classList.add("is-bumped");
  };

  const addToCart = (id, qty) => {
    const product = byId.get(id);
    if (!product) return;
    const line = cart.find((item) => item.id === id);
    if (line) {
      line.qty = Math.min(99, line.qty + (qty || 1));
    } else {
      cart.push({ id, qty: qty || 1 });
    }
    writeCart(cart);
    renderBadge(true);
    if (cartRoot) renderCart();
    showToast(product.name + " added to cart");
  };

  const changeQty = (id, delta) => {
    const line = cart.find((item) => item.id === id);
    if (!line) return;
    line.qty = Math.min(99, Math.max(1, line.qty + delta));
    writeCart(cart);
    renderBadge(false);
    renderCart();
  };

  const removeLine = (id) => {
    const product = byId.get(id);
    cart = cart.filter((item) => item.id !== id);
    writeCart(cart);
    renderBadge(false);
    renderCart();
    if (product) showToast(product.name + " removed");
  };

  renderBadge(false);

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) return;
    cart = readCart();
    renderBadge(false);
    if (cartRoot) renderCart();
  });

  const setStuck = () => {
    if (!header) return;
    header.classList.toggle("is-stuck", window.scrollY > 8);
  };

  setStuck();
  window.addEventListener("scroll", setStuck, { passive: true });

  const closeNav = () => {
    if (!nav || !navToggle) return;
    nav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  };

  if (nav && navToggle) {
    navToggle.addEventListener("click", () => {
      const open = navToggle.getAttribute("aria-expanded") === "true";
      if (open) {
        closeNav();
      } else {
        nav.classList.add("is-open");
        navToggle.setAttribute("aria-expanded", "true");
        navToggle.setAttribute("aria-label", "Close menu");
      }
    });

    nav.addEventListener("click", (event) => {
      if (event.target.closest("a")) closeNav();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeNav();
    });
  }

  const productCard = (product) => {
    const article = document.createElement("article");
    article.className = "product";
    article.dataset.cat = product.cat;
    article.dataset.id = product.id;

    const media = document.createElement("div");
    media.className = "product-media";

    if (product.tag) {
      const tag = document.createElement("span");
      tag.className = "product-tag";
      tag.textContent = product.tag;
      media.appendChild(tag);
    }

    const image = document.createElement("img");
    image.src = product.image;
    image.alt = product.alt;
    image.width = 900;
    image.height = 1125;
    image.loading = "lazy";
    if (product.position) image.style.objectPosition = product.position;
    media.appendChild(image);

    const add = document.createElement("button");
    add.className = "product-add";
    add.type = "button";
    add.dataset.add = product.id;
    add.textContent = "Add to cart";
    media.appendChild(add);

    const info = document.createElement("div");
    info.className = "product-info";

    const title = document.createElement("h3");
    title.textContent = product.name;

    const detail = document.createElement("p");
    detail.className = "product-detail";
    detail.textContent = product.detail;

    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = money(product.price);

    info.append(title, detail, price);
    article.append(media, info);
    return article;
  };

  const grids = document.querySelectorAll("[data-product-grid]");

  grids.forEach((grid) => {
    const featuredOnly = grid.hasAttribute("data-featured");
    const list = featuredOnly ? products.filter((product) => product.featured) : products;
    grid.textContent = "";
    list.forEach((product) => grid.appendChild(productCard(product)));

    const section = grid.closest("section") || document;
    const filters = section.querySelectorAll("[data-filter]");
    const counter = section.querySelector("[data-shop-count]");

    const applyFilter = (category) => {
      let visible = 0;
      grid.querySelectorAll(".product").forEach((card) => {
        const match = category === "all" || card.dataset.cat === category;
        card.classList.toggle("is-hidden", !match);
        if (match) visible += 1;
      });
      if (counter) {
        counter.textContent = visible === 1 ? "1 piece" : visible + " pieces";
      }
    };

    filters.forEach((filter) => {
      filter.addEventListener("click", () => {
        filters.forEach((item) => item.classList.toggle("is-active", item === filter));
        applyFilter(filter.dataset.filter);
      });
    });

    applyFilter("all");

    grid.addEventListener("click", (event) => {
      const button = event.target.closest("[data-add]");
      if (!button) return;
      addToCart(button.dataset.add, 1);
    });
  });

  const cartRoot = document.querySelector("[data-cart-root]");
  const cartItems = document.querySelector("[data-cart-items]");
  const cartEmpty = document.querySelector("[data-cart-empty]");
  const cartSummary = document.querySelector("[data-cart-summary]");
  const cartSubtotal = document.querySelector("[data-cart-subtotal]");
  const cartTotal = document.querySelector("[data-cart-total]");
  const cartLede = document.querySelector("[data-cart-lede]");
  const checkout = document.querySelector("[data-checkout]");

  const renderCart = () => {
    if (!cartRoot || !cartItems) return;

    if (!cart.length) {
      cartItems.textContent = "";
      cartRoot.classList.add("is-empty");
      if (cartEmpty) cartEmpty.hidden = false;
      if (cartSummary) cartSummary.hidden = true;
      if (cartLede) cartLede.textContent = "Nothing here yet. The collection is waiting.";
      return;
    }

    cartRoot.classList.remove("is-empty");
    if (cartEmpty) cartEmpty.hidden = true;
    if (cartSummary) cartSummary.hidden = false;

    const fragment = document.createDocumentFragment();
    let subtotal = 0;

    cart.forEach((line) => {
      const product = byId.get(line.id);
      if (!product) return;
      const lineTotal = product.price * line.qty;
      subtotal += lineTotal;

      const item = document.createElement("article");
      item.className = "cart-item";
      item.dataset.line = product.id;

      const link = document.createElement("a");
      link.className = "cart-item-media";
      link.href = "shop.html#" + product.id;
      link.setAttribute("aria-label", "View " + product.name);

      const image = document.createElement("img");
      image.src = product.image;
      image.alt = product.alt;
      image.width = 240;
      image.height = 300;
      if (product.position) image.style.objectPosition = product.position;
      link.appendChild(image);

      const info = document.createElement("div");
      info.className = "cart-item-info";

      const title = document.createElement("h3");
      title.textContent = product.name;

      const detail = document.createElement("p");
      detail.className = "product-detail";
      detail.textContent = product.detail;

      const unit = document.createElement("p");
      unit.className = "cart-item-unit";
      unit.textContent = money(product.price) + " each";

      info.append(title, detail, unit);

      const qty = document.createElement("div");
      qty.className = "qty";
      qty.setAttribute("role", "group");
      qty.setAttribute("aria-label", "Quantity for " + product.name);

      const minus = document.createElement("button");
      minus.className = "qty-btn";
      minus.type = "button";
      minus.dataset.qty = "-1";
      minus.setAttribute("aria-label", "Decrease quantity of " + product.name);
      minus.textContent = "−";

      const value = document.createElement("span");
      value.className = "qty-value";
      value.setAttribute("aria-live", "polite");
      value.textContent = String(line.qty);

      const plus = document.createElement("button");
      plus.className = "qty-btn";
      plus.type = "button";
      plus.dataset.qty = "1";
      plus.setAttribute("aria-label", "Increase quantity of " + product.name);
      plus.textContent = "+";

      qty.append(minus, value, plus);

      const total = document.createElement("p");
      total.className = "cart-item-total";
      total.textContent = money(lineTotal);

      const remove = document.createElement("button");
      remove.className = "cart-remove";
      remove.type = "button";
      remove.dataset.remove = product.id;
      remove.textContent = "Remove";

      item.append(link, info, qty, total, remove);
      fragment.appendChild(item);
    });

    cartItems.textContent = "";
    cartItems.appendChild(fragment);

    if (cartSubtotal) cartSubtotal.textContent = money(subtotal);
    if (cartTotal) cartTotal.textContent = money(subtotal);
    if (cartLede) {
      const totalQty = countCart(cart);
      cartLede.textContent = totalQty === 1 ? "1 piece reserved for you." : totalQty + " pieces reserved for you.";
    }
  };

  if (cartItems) {
    cartItems.addEventListener("click", (event) => {
      const item = event.target.closest(".cart-item");
      if (!item) return;
      const id = item.dataset.line;

      const stepper = event.target.closest("[data-qty]");
      if (stepper) {
        changeQty(id, Number(stepper.dataset.qty));
        return;
      }

      const remove = event.target.closest("[data-remove]");
      if (remove) removeLine(id);
    });
  }

  if (checkout) {
    checkout.addEventListener("click", () => {
      if (!cart.length) return;
      showToast("Demo storefront — checkout is disabled.");
    });
  }

  if (cartRoot) renderCart();

  if (newsForm && newsNote) {
    newsForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const field = newsForm.querySelector("input[type=email]");
      const value = field ? field.value.trim() : "";
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
      newsNote.textContent = valid ? "Thank you — you are on the list." : "Please enter a valid email address.";
      newsNote.style.color = valid ? "#c6a15b" : "#e79a7d";
      if (valid) newsForm.reset();
    });
  }

  const revealTargets = document.querySelectorAll(
    ".hero-copy > *, .hero-media, .collection-card, .product, .craft-media, .craft-copy, .showroom-media, .showroom-card, .section-head, .quote blockquote, .page-head-copy > *, .cart-summary"
  );

  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
    return;
  }

  revealTargets.forEach((element) => element.classList.add("reveal"));

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
  );

  revealTargets.forEach((element) => observer.observe(element));

  window.setTimeout(() => {
    revealTargets.forEach((element) => element.classList.add("is-visible"));
  }, 2600);
})();
