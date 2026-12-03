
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

// Kategorien und Filter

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

// Navigation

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

// Preisformatierung

function formatPrice(value) {
  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR"
  }).format(value);
}

// Reservierungsstatus einzelner Varianten

function getReservationStatus(product, link) {
  const itemId = link?.id || product.id;

  const directReservation = reservations[itemId];

  if (directReservation) {
    return {
      available: false,
      reserved: true,
      blocked: false,
      label: "Bereits reserviert"
    };
  }

  const group =
    link?.reservationGroup ||
    product.reservationGroup;

  if (group) {
    const groupReserved = window.WISHLIST_PRODUCTS.some(p =>
      (p.links || []).some(l =>
        (l.reservationGroup || p.reservationGroup) === group &&
        Boolean(reservations[l.id || p.id])
      )
    );

    if (groupReserved) {
      return {
        available: false,
        reserved: false,
        blocked: true,
        label: "Andere Variante reserviert"
      };
    }
  }

  return {
    available: true,
    reserved: false,
    blocked: false,
    label: "Wunsch reservieren"
  };
}

// Einheitlicher Reservierungsbutton

function createReserveButton(product, link) {
  const state = getReservationStatus(product, link);

  const button = document.createElement("button");

  button.className = "primary";
  button.textContent = state.label;
  button.disabled = !state.available;

  button.style.opacity =
    state.available ? "1" : ".55";

  button.addEventListener("click", () => {
    openReservation(product, link);
  });

  return button;
}

// Statusanzeige

function createStatus(product, link) {
  const state = getReservationStatus(product, link);

  const status = document.createElement("div");

  status.className =
    "status" + (!state.available ? " reserved" : "");

  if (state.reserved) {
    status.textContent = "Bereits vergeben";
  } else if (state.blocked) {
    status.textContent = "Andere Variante bereits vergeben";
  } else {
    status.textContent = "Noch verfügbar";
  }

  return status;
}

// Verfügbare Varianten zählen

function countAvailableVariants(product) {
  return (product.links || []).filter(link =>
    getReservationStatus(product, link).available
  ).length;
}

// Händlerlink

function createShopLink(link, label) {
  const a = document.createElement("a");

  a.className = "secondary";
  a.href = link.url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";

  a.textContent =
    label || link.label || "Zum Produkt";

  return a;
}

// Bildergalerie für mehrere Varianten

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

    // Bevorzugte Farbe und Angebotshinweis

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

    // Produktbild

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

    // Produktname

    const label = document.createElement("div");

    label.textContent = link.label || product.name;

    Object.assign(label.style, {
      fontWeight: "500",
      overflowWrap: "anywhere"
    });

    item.appendChild(label);

    // Angebotspreise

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

        oldPrice.textContent =
          formatPrice(link.originalPrice);

        oldPrice.style.textDecoration = "line-through";
        oldPrice.style.opacity = ".65";

        priceRow.appendChild(oldPrice);
      }

      const newPrice = document.createElement("span");

      newPrice.textContent =
        formatPrice(link.offerPrice);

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

    // Händlerlink

    const shopLink = createShopLink(link, "Zum Produkt");

    Object.assign(shopLink.style, {
      marginTop: "auto",
      textAlign: "center"
    });

    item.appendChild(shopLink);

    // Eigener Reservierungsbutton für jede Variante

    const reserveButton = createReserveButton(
      product,
      link
    );

    Object.assign(reserveButton.style, {
      width: "100%",
      whiteSpace: "normal",
      boxSizing: "border-box"
    });

    item.appendChild(reserveButton);

    // Individueller Status

    const status = createStatus(product, link);

    item.appendChild(status);

    gallery.appendChild(item);
  });

  return gallery;
}

// Detailansicht

function renderDetail(product) {
  detailPage.innerHTML = "";

  const card = document.createElement("article");

  card.className = "product";

  const links = product.links || [];

  const hasVariants = links.length > 1;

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

  if (!hasVariants) {
    links.forEach(link => {
      actions.appendChild(createShopLink(link));
    });

    actions.appendChild(
      createReserveButton(product, links[0])
    );

    body.append(
      actions,
      createStatus(product, links[0])
    );
  } else {
    const available = countAvailableVariants(product);

    const status = document.createElement("div");

    status.className =
      "status" + (available === 0 ? " reserved" : "");

    status.textContent =
      `${available} von ${links.length} Varianten verfügbar`;

    body.appendChild(status);
  }

  card.append(image, body);

  detailPage.appendChild(card);

  const back = document.createElement("button");

  back.className = "secondary";

  back.textContent = "← Zurück zur Wunschliste";

  back.addEventListener("click", backToWishlist);

  detailPage.appendChild(back);
}

// Hauptseite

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
    const links = p.links || [];

    const hasVariants = links.length > 1;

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

    // Bisherige Händlerlinks beibehalten

    links.forEach(link => {
      actions.appendChild(createShopLink(link));
    });

    let status;

    if (hasVariants) {
      const available = countAvailableVariants(p);

      const chooseButton = document.createElement("button");

      chooseButton.className = "primary";

      chooseButton.textContent = "Varianten ansehen";

      chooseButton.addEventListener("click", () => {
        openProduct(p);
      });

      actions.appendChild(chooseButton);

      status = document.createElement("div");

      status.className =
        "status" + (available === 0 ? " reserved" : "");

      status.textContent =
        `${available} von ${links.length} Varianten verfügbar`;
    } else {
      actions.appendChild(
        createReserveButton(p, links[0])
      );

      status = createStatus(p, links[0]);
    }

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

// Reservierungsdialog

function openReservation(product, link) {
  if (!API_BASE) {
    alert(
      "Die Reservierungsfunktion wird noch eingerichtet."
    );

    return;
  }

  const state = getReservationStatus(product, link);

  if (!state.available) {
    alert("Dieser Wunsch ist nicht mehr verfügbar.");

    return;
  }

  selectedProduct = {
    id: link?.id || product.id,
    parentId: product.id,
    name: (product.links || []).length > 1
      ? link.label
      : product.name,
    reservationGroup:
      link?.reservationGroup ||
      product.reservationGroup ||
      null
  };

  document.getElementById("dialog-title").textContent =
    selectedProduct.name;

  document.getElementById("reserve-error").textContent =
    "";

  form.reset();

  dialog.showModal();
}

// Dialog schließen

document
  .getElementById("close-dialog")
  .addEventListener("click", () => {
    dialog.close();
  });

searchEl.addEventListener("input", renderWishlist);

window.addEventListener("popstate", renderRoute);

// Reservierung speichern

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

    await loadReservations();

  } catch (error) {
    document.getElementById("reserve-error").textContent =
      error.message;

  } finally {
    button.disabled = false;

    button.textContent = "Verbindlich reservieren";
  }
});

// Gespeicherte Reservierungen laden

async function loadReservations() {
  if (!API_BASE) {
    renderRoute();

    return;
  }

  try {
    const response = await fetch(
      `${API_BASE}/reservations`,
      {
        cache: "no-store"
      }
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


/* =========================================
   WEIHNACHTSWUNSCHLISTE 2026
   Weihnachtsmodus und Reservierungspause
   ========================================= */

(function () {

  const RESERVATIONS_PAUSED = true;

  /* Persönliche Weihnachtsbegrüßung */

  function addChristmasWelcome() {

    const hero = document.querySelector(".hero-copy");

    if (!hero) return;

    if (document.getElementById("christmas-welcome")) {
      return;
    }

    const welcome = document.createElement("section");

    welcome.id = "christmas-welcome";
    welcome.className = "christmas-welcome";

    welcome.innerHTML = `
      <div class="christmas-decoration"
           aria-hidden="true">
        ✦ ❄ ✦
      </div>

      <h2>Frohe Weihnachten!</h2>

      <p>
        Dieses Jahr habe ich gemeinsam mit
        Chetty meine Weihnachtswünsche
        für euch zusammengestellt.
      </p>

      <p>
        Hier findet ihr eine Auswahl an Dingen,
        über die ich mich sehr freuen würde.
      </p>

      <div class="christmas-information">

        <div class="christmas-info-item">
          <strong>🎁 Geschenkebudget</strong>
          <span>150 € pro Person</span>
        </div>

        <div class="christmas-info-item">
          <strong>💬 Abstimmung</strong>
          <span>
            Bitte stimmt euch vor dem Kauf
            kurz über WhatsApp ab, damit
            nichts doppelt gekauft wird.
          </span>
        </div>

        <div class="christmas-info-item">
          <strong>🏷️ Preise</strong>
          <span>
            Die angegebenen Preise dienen
            der Orientierung und können
            je nach Händler und Angebot
            abweichen.
          </span>
        </div>

      </div>

      <p class="christmas-signature">
        Viel Spaß beim Stöbern! 🎄
      </p>
    `;

    hero.appendChild(welcome);
  }


  /* Reservierungsfunktion vorläufig ausblenden */

  function hideReservationButtons() {

    if (!RESERVATIONS_PAUSED) return;

    const reservationLabels = [
      "wunsch reservieren",
      "reservieren",
      "bereits reserviert",
      "meine reservierungen",
      "reservierung freigeben",
      "reservierung aufheben",
      "reservierung stornieren"
    ];

    document.querySelectorAll(
      'button, [role="button"], a'
    ).forEach(element => {

      const label = element.textContent
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");

      if (reservationLabels.includes(label)) {

        element.classList.add(
          "reservation-paused"
        );

        element.hidden = true;
      }
    });

    const dialog = document.getElementById(
      "reserve-dialog"
    );

    if (
      dialog &&
      dialog.open &&
      typeof dialog.close === "function"
    ) {
      dialog.close();
    }
  }


  /* Fehlende Preise in der Übersicht ergänzen */

  function addMissingOverviewPrices() {

    const products = window.WISHLIST_PRODUCTS || [];

    document.querySelectorAll(
      "main h2, main h3, main h4"
    ).forEach(heading => {

      const product = products.find(item =>
        item.name === heading.textContent.trim()
      );

      if (!product || !product.price) return;

      const parent = heading.parentElement;

      if (!parent) return;

      if (parent.querySelector(
        ".christmas-product-price"
      )) return;

      if (parent.textContent.includes(
        String(product.price)
      )) return;

      const price = document.createElement("p");

      price.className = "christmas-product-price";
      price.textContent = product.price;

      heading.insertAdjacentElement(
        "afterend",
        price
      );
    });
  }


  /* Preise einzelner Produktvarianten ergänzen */

  function addVariantPrices() {

    const products = window.WISHLIST_PRODUCTS || [];

    const productLinks = products.flatMap(product =>
      Array.isArray(product.links)
        ? product.links
        : []
    );

    document.querySelectorAll(
      "main a[href]"
    ).forEach(anchor => {

      const link = productLinks.find(item =>
        item.url === anchor.getAttribute("href")
      );

      if (!link || !link.price) return;

      if (anchor.querySelector(
        ".christmas-variant-price"
      )) return;

      if (anchor.textContent.includes(
        String(link.price)
      )) return;

      const price = document.createElement("span");

      price.className = "christmas-variant-price";

      price.textContent = " · " + link.price;

      anchor.appendChild(price);
    });
  }


  /* Weihnachtsmodus aktualisieren */

  function updateChristmasMode() {

    addChristmasWelcome();
    hideReservationButtons();
    addMissingOverviewPrices();
    addVariantPrices();
  }


  /* Auch nach Navigation und Filterwechsel anwenden */

  function initializeChristmasMode() {

    updateChristmasMode();

    let updateScheduled = false;

    const observer = new MutationObserver(() => {

      if (updateScheduled) return;

      updateScheduled = true;

      requestAnimationFrame(() => {

        updateScheduled = false;

        updateChristmasMode();
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }


  /* Initialisierung */

  if (document.readyState === "loading") {

    document.addEventListener(
      "DOMContentLoaded",
      initializeChristmasMode
    );

  } else {

    initializeChristmasMode();
  }

})();
