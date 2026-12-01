
const API_BASE = "";

const productsEl = document.getElementById("products");
const filtersEl = document.getElementById("filters");
const searchEl = document.getElementById("search");
const dialog = document.getElementById("reserve-dialog");
const form = document.getElementById("reserve-form");
const wishlistPage = document.getElementById("liste");
const detailPage = document.getElementById("product-detail");

let activeCategory = "Alle";
let reservations = {};
let selectedProduct = null;

const categories = [
  "Alle",
  ...new Set(window.WISHLIST_PRODUCTS.map(p => p.category))
];

categories.forEach(category => {
  const button = document.createElement("button");

  button.className =
    "filter" + (category === "Alle" ? " active" : "");

  button.textContent = category;

  button.addEventListener("click", () => {
    activeCategory = category;

    document.querySelectorAll(".filter").forEach(b =>
      b.classList.toggle("active", b.textContent === category)
    );

    renderWishlist();
  });

  filtersEl.appendChild(button);
});

function openProduct(product) {
  const url = new URL(window.location.href);
  url.searchParams.set("produkt", product.id);
  history.pushState({}, "", url);
  renderRoute();
}

function backToWishlist() {
  const url = new URL(window.location.href);
  url.searchParams.delete("produkt");
  history.pushState({}, "", url);
  renderRoute();
}

function renderRoute() {
  const productId = new URLSearchParams(
    window.location.search
  ).get("produkt");

  if (productId) {
    const product = window.WISHLIST_PRODUCTS.find(
      p => p.id === productId
    );

    if (product) {
      wishlistPage.hidden = true;
      detailPage.hidden = false;

      renderDetail(product);

      window.scrollTo(0, 0);
      return;
    }
  }

  wishlistPage.hidden = false;
  detailPage.hidden = true;

  renderWishlist();
}

function formatPrice(value) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR"
  }).format(value);
}

// Bilder und Händlerlinks der Auswahlmöglichkeiten

function createVariantGallery(product) {
  const gallery = document.createElement("div");

  gallery.className = "variant-gallery";

  Object.assign(gallery.style, {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "16px",
    width: "100%",
    boxSizing: "border-box",
    padding: "12px",
    alignItems: "stretch"
  });

  (product.links || []).forEach(link => {
    const item = document.createElement("div");

    item.className = "variant-item";

    Object.assign(item.style, {
      display: "flex",
      flexDirection: "column",
      gap: "10px",
      padding: "10px",
      border: "1px solid rgba(128, 128, 128, 0.25)",
      borderRadius: "12px",
      minWidth: "0",
      overflow: "hidden"
    });

    // Hinweis ausschließlich bei bevorzugter Variante

    if (link.offerNotice) {
      const notice = document.createElement("div");

      notice.textContent = link.offerNotice;

      Object.assign(notice.style, {
        color: "#b45309",
        fontWeight: "500",
        textAlign: "center"
      });

      item.appendChild(notice);
    }

    // Individuelles Produktbild

    if (link.image) {
      const img = document.createElement("img");

      img.src = link.image;
      img.alt = link.label || product.name;
      img.loading = "lazy";

      Object.assign(img.style, {
        width: "100%",
        aspectRatio: "1 / 1",
        maxHeight: "280px",
        objectFit: "contain",
        backgroundColor: "#ffffff",
        borderRadius: "8px"
      });

      item.appendChild(img);
    }

    // Name der Auswahlmöglichkeit

    const label = document.createElement("div");

    label.textContent = link.label || product.name;

    Object.assign(label.style, {
      fontWeight: "500",
      overflowWrap: "anywhere"
    });

    item.appendChild(label);

    // Hinterlegte Angebotspreise

    if (typeof link.offerPrice === "number") {
      const priceRow = document.createElement("div");

      Object.assign(priceRow.style, {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "8px"
      });

      if (
        typeof link.originalPrice === "number" &&
        link.originalPrice > link.offerPrice
      ) {
        const oldPrice = document.createElement("span");

        oldPrice.textContent = formatPrice(link.originalPrice);

        oldPrice.style.textDecoration = "line-through";
        oldPrice.style.opacity = ".65";

        priceRow.appendChild(oldPrice);
      }

      const newPrice = document.createElement("span");

      newPrice.textContent = formatPrice(link.offerPrice);
      newPrice.style.fontWeight = "600";
      newPrice.style.color = "#15803d";

      priceRow.appendChild(newPrice);
      item.appendChild(priceRow);

      const priceNote = document.createElement("div");

      priceNote.textContent =
        "Zuletzt erfasster Angebotspreis";

      priceNote.style.opacity = ".7";

      item.appendChild(priceNote);
    }

    // Individueller Händlerlink

    const a = document.createElement("a");

    a.className = "secondary";
    a.href = link.url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = "Zum Produkt";

    Object.assign(a.style, {
      marginTop: "auto",
      textAlign: "center"
    });

    item.appendChild(a);
    gallery.appendChild(item);
  });

  return gallery;
}

// Detailansicht

function renderDetail(product) {
  detailPage.innerHTML = "";

  const card = document.createElement("article");
  card.className = "product";

  const hasVariants = (product.links || []).length > 1;

  let image;

  if (hasVariants) {
    image = createVariantGallery(product);
  } else {
    image = document.createElement("div");
    image.className = "product-image";

    if (product.image) {
      const img = document.createElement("img");

      img.src = product.image;
      img.alt = product.name;

      image.appendChild(img);
    } else {
      image.textContent = "Produktbild ergänzen";
    }
  }

  const body = document.createElement("div");
  body.className = "product-body";

  const category = document.createElement("div");
  category.className = "category";
  category.textContent = product.category;

  const title = document.createElement("h2");
  title.textContent = product.name;

  const description = document.createElement("p");
  description.textContent = product.description;

  const brand = document.createElement("div");
  brand.className = "brand-line";

  brand.textContent = product.brand
    ? `Marke / Modell: ${product.brand}`
    : "Marke / Modell noch offen";

  body.append(category, title, description, brand);

  if (product.details) {
    const details = document.createElement("p");

    details.textContent = product.details;
    body.appendChild(details);
  }

  if (product.price) {
    const price = document.createElement("p");

    price.textContent = `Preis: ${product.price}`;
    body.appendChild(price);
  }

  const actions = document.createElement("div");
  actions.className = "product-actions";

  // Einzelprodukte behalten ihre bisherigen Händlerlinks.
  // Bei mehreren Varianten stehen die Links direkt am Bild.

  if (!hasVariants) {
    (product.links || []).forEach(link => {
      const a = document.createElement("a");

      a.className = "secondary";
      a.href = link.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = link.label || "Zum Produkt";

      actions.appendChild(a);
    });
  }

  const reservation = reservations[product.id];

  const reserve = document.createElement("button");

  reserve.className = "primary";

  reserve.textContent = reservation
    ? "Bereits reserviert"
    : "Wunsch reservieren";

  reserve.disabled = Boolean(reservation);
  reserve.style.opacity = reservation ? ".55" : "1";

  reserve.addEventListener("click", () =>
    openReservation(product)
  );

  actions.appendChild(reserve);

  const status = document.createElement("div");

  status.className =
    "status" + (reservation ? " reserved" : "");

  status.textContent = reservation
    ? `Reserviert von ${reservation.name}`
    : "Noch verfügbar";

  body.append(actions, status);

  card.append(image, body);
  detailPage.appendChild(card);

  const back = document.createElement("button");

  back.className = "secondary";
  back.textContent = "← Zurück zur Wunschliste";

  back.addEventListener("click", backToWishlist);

  detailPage.appendChild(back);
}

// Hauptseite – unverändert

function renderWishlist() {
  const query = searchEl.value
    .trim()
    .toLocaleLowerCase("de");

  const shown = window.WISHLIST_PRODUCTS.filter(p =>
    (activeCategory === "Alle" ||
      p.category === activeCategory) &&
    [p.name, p.brand, p.description, p.category]
      .join(" ")
      .toLocaleLowerCase("de")
      .includes(query)
  );

  document.getElementById("count").textContent =
    `${shown.length} ${
      shown.length === 1 ? "Wunsch" : "Wünsche"
    }`;

  productsEl.innerHTML = "";

  shown.forEach(p => {
    const reservation = reservations[p.id];

    const card = document.createElement("article");

    card.className = "product";
    card.tabIndex = 0;

    card.setAttribute("role", "link");

    card.setAttribute(
      "aria-label",
      `${p.name} – Details ansehen`
    );

    card.addEventListener("click", event => {
      if (event.target.closest("a, button")) return;

      openProduct(p);
    });

    card.addEventListener("keydown", event => {
      if (event.target !== card) return;

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();

        openProduct(p);
      }
    });

    const image = document.createElement("div");
    image.className = "product-image";

    if (p.image) {
      const img = document.createElement("img");

      img.src = p.image;
      img.alt = p.name;

      image.appendChild(img);
    } else {
      image.textContent = "Produktbild ergänzen";
    }

    const body = document.createElement("div");
    body.className = "product-body";

    const category = document.createElement("div");
    category.className = "category";
    category.textContent = p.category;

    const title = document.createElement("h3");
    title.textContent = p.name;

    const desc = document.createElement("p");
    desc.textContent = p.description;

    const brand = document.createElement("div");
    brand.className = "brand-line";

    brand.textContent = p.brand
      ? `Marke / Vorschlag: ${p.brand}`
      : "Marke / Modell noch offen";

    const actions = document.createElement("div");
    actions.className = "product-actions";

    (p.links || []).forEach(link => {
      const a = document.createElement("a");

      a.className = "secondary";
      a.href = link.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = link.label || "Zum Produkt";

      actions.appendChild(a);
    });

    const reserve = document.createElement("button");

    reserve.className = "primary";

    reserve.textContent = reservation
      ? "Bereits reserviert"
      : "Wunsch reservieren";

    reserve.disabled = Boolean(reservation);
    reserve.style.opacity = reservation ? ".55" : "1";

    reserve.addEventListener("click", () =>
      openReservation(p)
    );

    actions.appendChild(reserve);

    const status = document.createElement("div");

    status.className =
      "status" + (reservation ? " reserved" : "");

    status.textContent = reservation
      ? `Reserviert von ${reservation.name}`
      : "Noch verfügbar";

    body.append(
      category,
      title,
      desc,
      brand,
      actions,
      status
    );

    card.append(image, body);
    productsEl.appendChild(card);
  });

  if (!shown.length) {
    productsEl.textContent =
      "Keine passenden Wünsche gefunden.";
  }
}

// Reservierungsfunktion – unverändert

function openReservation(product) {
  if (!API_BASE) {
    alert(
      "Die Reservierungsfunktion ist noch nicht aktiviert. Bitte zuerst den Cloudflare-Worker einrichten (Anleitung in README)."
    );

    return;
  }

  selectedProduct = product;

  document.getElementById("dialog-title").textContent =
    product.name;

  document.getElementById("reserve-error").textContent =
    "";

  form.reset();
  dialog.showModal();
}

document
  .getElementById("close-dialog")
  .addEventListener("click", () => {
    dialog.close();
  });

searchEl.addEventListener("input", renderWishlist);

window.addEventListener("popstate", renderRoute);

form.addEventListener("submit", async event => {
  event.preventDefault();

  if (!selectedProduct) return;

  const button = document.getElementById("reserve-submit");

  button.disabled = true;
  button.textContent = "Wird gespeichert …";

  try {
    const response = await fetch(
      `${API_BASE}/reservations`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          productId: selectedProduct.id,
          name: document
            .getElementById("reserve-name")
            .value.trim(),
          note: document
            .getElementById("reserve-note")
            .value.trim()
        })
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(
        result.error || "Reservierung fehlgeschlagen."
      );
    }

    reservations[selectedProduct.id] = {
      name: document
        .getElementById("reserve-name")
        .value.trim()
    };

    dialog.close();
    renderRoute();

  } catch (error) {
    document.getElementById("reserve-error").textContent =
      error.message;

  } finally {
    button.disabled = false;
    button.textContent = "Verbindlich reservieren";
  }
});

async function loadReservations() {
  if (!API_BASE) {
    renderRoute();
    return;
  }

  try {
    const response = await fetch(
      `${API_BASE}/reservations`
    );

    if (response.ok) {
      reservations = await response.json();
    }

  } catch (error) {
    console.warn(
      "Reservierungen konnten nicht geladen werden.",
      error
    );
  }

  renderRoute();
}

loadReservations();
