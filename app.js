
/* =========================================
   WEIHNACHTSWUNSCHLISTE 2026
   ========================================= */

const API_BASE = "";
const RESERVATIONS_PAUSED = true;

const products = window.WISHLIST_PRODUCTS || [];

const productsEl =
  document.getElementById("products");

const filtersEl =
  document.getElementById("filters");

const searchEl =
  document.getElementById("search");

const dialog =
  document.getElementById("reserve-dialog");

const form =
  document.getElementById("reserve-form");

const wishlistPage =
  document.getElementById("liste");

const detailPage =
  document.getElementById("product-detail");

const hero =
  document.querySelector(".hero");

let activeCategory = "Alle";
let reservations = {};
let selectedProduct = null;


/* =========================================
   HILFSFUNKTIONEN
   ========================================= */

function element(tag, className, text) {

  const el = document.createElement(tag);

  if (className) {
    el.className = className;
  }

  if (text !== undefined && text !== null) {
    el.textContent = text;
  }

  return el;

}

function formatPrice(value) {

  return new Intl.NumberFormat("de-DE", {
    style: "currency",
    currency: "EUR"
  }).format(value);

}

function displayPrice(value) {

  if (typeof value === "number") {
    return formatPrice(value);
  }

  return value ? String(value) : "";

}


/* =========================================
   KATEGORIEN UND FILTER
   ========================================= */

const categories = [
  "Alle",
  ...new Set(products.map(p => p.category))
];

categories.forEach(category => {

  const button = element(
    "button",
    "filter",
    category
  );

  button.type = "button";

  button.classList.toggle(
    "active",
    category === activeCategory
  );

  button.addEventListener("click", () => {

    activeCategory = category;

    document.querySelectorAll(".filter")
      .forEach(b => {

        b.classList.toggle(
          "active",
          b.textContent === category
        );

      });

    renderWishlist();

  });

  filtersEl.appendChild(button);

});


/* =========================================
   NAVIGATION
   ========================================= */

function openProduct(product) {

  const url = new URL(window.location.href);

  url.searchParams.set(
    "produkt",
    product.id
  );

  url.hash = "";

  history.pushState({}, "", url);

  renderRoute();

}

function backToWishlist() {

  const url = new URL(window.location.href);

  url.searchParams.delete("produkt");
  url.hash = "liste";

  history.pushState({}, "", url);

  renderRoute();

  wishlistPage.scrollIntoView({
    behavior: "auto"
  });

}

function renderRoute() {

  const productId = new URLSearchParams(
    window.location.search
  ).get("produkt");

  const product = products.find(
    p => p.id === productId
  );

  if (product) {

    wishlistPage.hidden = true;
    detailPage.hidden = false;

    if (hero) {
      hero.hidden = true;
    }

    renderDetail(product);

    window.scrollTo(0, 0);

    return;

  }

  wishlistPage.hidden = false;
  detailPage.hidden = true;

  if (hero) {
    hero.hidden = false;
  }

  renderWishlist();

}


/* =========================================
   PRODUKTBILDER
   ========================================= */

function createProductImage(product) {

  const image = element(
    "div",
    "product-image"
  );

  const source =
    product.image ||
    product.links?.[0]?.image;

  if (source) {

    const img = document.createElement("img");

    img.src = source;
    img.alt = product.name;
    img.loading = "lazy";

    image.appendChild(img);

  } else {

    image.textContent =
      "Produktbild ergänzen";

  }

  return image;

}


/* =========================================
   PREISANZEIGE
   ========================================= */

function createProductPrice(product) {

  const price = element(
    "p",
    "christmas-product-price"
  );

  if (product.price) {

    price.textContent =
      displayPrice(product.price);

  } else if (
    typeof product.offerPrice === "number"
  ) {

    price.textContent =
      formatPrice(product.offerPrice);

  } else if (
    product.links?.length === 1 &&
    product.links[0].price
  ) {

    price.textContent =
      displayPrice(product.links[0].price);

  } else if (
    product.links?.length === 1 &&
    typeof product.links[0].offerPrice ===
      "number"
  ) {

    price.textContent =
      formatPrice(product.links[0].offerPrice);

  } else {

    price.hidden = true;

  }

  return price;

}


/* =========================================
   HÄNDLERLINKS
   ========================================= */

function createShopLink(
  link,
  label,
  includePrice = true
) {

  const a = element("a", "secondary");

  a.href = link.url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";

  a.textContent =
    label ||
    link.label ||
    "Zum Produkt";

  if (includePrice) {

    const priceText =
      typeof link.offerPrice === "number"
        ? formatPrice(link.offerPrice)
        : displayPrice(link.price);

    if (priceText) {

      const price = element(
        "span",
        "christmas-variant-price",
        " · " + priceText
      );

      a.appendChild(price);

    }

  }

  return a;

}


/* =========================================
   ANGEBOTSPREISE
   ========================================= */

function createOfferPrice(link) {

  const wrapper = element("div");

  if (typeof link.offerPrice !== "number") {

    if (link.price) {

      wrapper.appendChild(
        element(
          "span",
          "christmas-variant-price",
          displayPrice(link.price)
        )
      );

    }

    return wrapper;

  }

  const row = element(
    "div",
    "offer-price-row"
  );

  if (
    typeof link.originalPrice === "number" &&
    link.originalPrice > link.offerPrice
  ) {

    row.appendChild(
      element(
        "span",
        "offer-price-old",
        formatPrice(link.originalPrice)
      )
    );

  }

  row.appendChild(
    element(
      "span",
      "offer-price-current",
      formatPrice(link.offerPrice)
    )
  );

  wrapper.appendChild(row);

  wrapper.appendChild(
    element(
      "div",
      "offer-price-note",
      "Zuletzt erfasster Angebotspreis"
    )
  );

  return wrapper;

}


/* =========================================
   VARIANTEN UND BILDERGALERIE
   ========================================= */

function createVariantGallery(product) {

  const gallery = element(
    "div",
    "variant-gallery"
  );

  (product.links || []).forEach(link => {

    const item = element(
      "div",
      "variant-item"
    );

    /* Bevorzugte Varianten und Hinweise */

    if (link.offerNotice) {

      item.appendChild(
        element(
          "div",
          "variant-notice",
          link.offerNotice
        )
      );

    }

    /* Bild der jeweiligen Variante */

    if (link.image) {

      const img = document.createElement("img");

      img.src = link.image;

      img.alt =
        link.label || product.name;

      img.loading = "lazy";

      item.appendChild(img);

    }

    /* Variantenname */

    item.appendChild(
      element(
        "div",
        "variant-label",
        link.label || product.name
      )
    );

    /* Einzelpreis */

    if (
      link.price ||
      typeof link.offerPrice === "number"
    ) {

      item.appendChild(
        createOfferPrice(link)
      );

    }

    /* Händlerlink */

    item.appendChild(
      createShopLink(
        link,
        "Zum Produkt",
        false
      )
    );

    /* Reservierungen aktuell deaktiviert */

    if (!RESERVATIONS_PAUSED) {

      item.appendChild(
        createReserveButton(product, link)
      );

      item.appendChild(
        createStatus(product, link)
      );

    }

    gallery.appendChild(item);

  });

  return gallery;

}


/* =========================================
   PRODUKTBESCHREIBUNG
   ========================================= */

function createProductBody(product, isDetail) {

  const body = element(
    "div",
    "product-body"
  );

  const category = element(
    "div",
    "category",
    product.category
  );

  const title = element(
    isDetail ? "h2" : "h3",
    "",
    product.name
  );

  const price = createProductPrice(product);

  const description = element(
    "p",
    "",
    product.description
  );

  const brand = element(
    "div",
    "brand-line",
    product.brand
      ? `Marke / Modell: ${product.brand}`
      : "Marke / Modell noch offen"
  );

  body.append(
    category,
    title,
    price,
    description,
    brand
  );

  if (isDetail && product.details) {

    body.appendChild(
      element("p", "", product.details)
    );

  }

  return body;

}


/* =========================================
   DETAILANSICHT
   ========================================= */

function renderDetail(product) {

  detailPage.replaceChildren();

  const card = element(
    "article",
    "product"
  );

  const links = product.links || [];

  const hasVariants =
    links.length > 1;

  const image = hasVariants
    ? createVariantGallery(product)
    : createProductImage(product);

  const body = createProductBody(
    product,
    true
  );

  const actions = element(
    "div",
    "product-actions"
  );

  if (!hasVariants) {

    links.forEach(link => {

      actions.appendChild(
        createShopLink(link)
      );

    });

    if (!RESERVATIONS_PAUSED) {

      actions.appendChild(
        createReserveButton(
          product,
          links[0]
        )
      );

    }

    body.appendChild(actions);

    if (!RESERVATIONS_PAUSED) {

      body.appendChild(
        createStatus(product, links[0])
      );

    }

  } else if (!RESERVATIONS_PAUSED) {

    const available =
      countAvailableVariants(product);

    body.appendChild(
      element(
        "div",
        "status",
        `${available} von ${links.length} ` +
        "Varianten verfügbar"
      )
    );

  }

  card.append(image, body);

  detailPage.appendChild(card);

  const back = element(
    "button",
    "secondary",
    "← Zurück zur Wunschliste"
  );

  back.type = "button";

  back.addEventListener(
    "click",
    backToWishlist
  );

  detailPage.appendChild(back);

}


/* =========================================
   WUNSCHLISTE / HAUPTSEITE
   ========================================= */

function renderWishlist() {

  const query = searchEl.value
    .trim()
    .toLocaleLowerCase("de");

  const shown = products.filter(p => {

    const categoryMatches =
      activeCategory === "Alle" ||
      p.category === activeCategory;

    const searchable = [
      p.name,
      p.brand,
      p.description,
      p.category,
      p.details,
      ...(p.links || []).map(
        link => link.label
      )
    ]
      .join(" ")
      .toLocaleLowerCase("de");

    return (
      categoryMatches &&
      searchable.includes(query)
    );

  });

  document.getElementById("count")
    .textContent =
      `${shown.length} ${
        shown.length === 1
          ? "Wunsch"
          : "Wünsche"
      }`;

  productsEl.replaceChildren();

  shown.forEach(product => {

    const links = product.links || [];

    const hasVariants =
      links.length > 1;

    const card = element(
      "article",
      "product"
    );

    card.tabIndex = 0;

    card.setAttribute(
      "role",
      "link"
    );

    card.setAttribute(
      "aria-label",
      `${product.name} – Details ansehen`
    );

    /* Produktkarte öffnen */

    card.addEventListener(
      "click",
      event => {

        if (
          event.target.closest("a, button")
        ) {
          return;
        }

        openProduct(product);

      }
    );

    card.addEventListener(
      "keydown",
      event => {

        if (event.target !== card) {
          return;
        }

        if (
          event.key === "Enter" ||
          event.key === " "
        ) {

          event.preventDefault();

          openProduct(product);

        }

      }
    );

    const image =
      createProductImage(product);

    const body =
      createProductBody(product, false);

    const actions = element(
      "div",
      "product-actions"
    );

    /* Bestehende Händlerlinks */

    links.forEach(link => {

      actions.appendChild(
        createShopLink(link)
      );

    });

    /* Varianten öffnen */

    if (hasVariants) {

      const chooseButton = element(
        "button",
        "primary",
        "Varianten ansehen"
      );

      chooseButton.type = "button";

      chooseButton.addEventListener(
        "click",
        () => openProduct(product)
      );

      actions.appendChild(chooseButton);

    } else if (!RESERVATIONS_PAUSED) {

      actions.appendChild(
        createReserveButton(
          product,
          links[0]
        )
      );

    }

    body.appendChild(actions);

    /* Reservierungsstatus nur bei Aktivierung */

    if (!RESERVATIONS_PAUSED) {

      if (hasVariants) {

        const available =
          countAvailableVariants(product);

        body.appendChild(
          element(
            "div",
            "status",
            `${available} von ${links.length} ` +
            "Varianten verfügbar"
          )
        );

      } else {

        body.appendChild(
          createStatus(product, links[0])
        );

      }

    }

    card.append(image, body);

    productsEl.appendChild(card);

  });

  if (!shown.length) {

    productsEl.textContent =
      "Keine passenden Wünsche gefunden.";

  }

}


/* =========================================
   RESERVIERUNGSLOGIK
   DERZEIT PAUSIERT
   ========================================= */

function getReservationStatus(product, link) {

  const itemId =
    link?.id || product.id;

  if (reservations[itemId]) {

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

    const groupReserved =
      products.some(p =>

        (p.links || []).some(l =>

          (
            l.reservationGroup ||
            p.reservationGroup
          ) === group &&

          Boolean(
            reservations[l.id || p.id]
          )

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

function createReserveButton(product, link) {

  const state =
    getReservationStatus(product, link);

  const button = element(
    "button",
    "primary",
    state.label
  );

  button.type = "button";

  button.disabled =
    RESERVATIONS_PAUSED ||
    !state.available;

  button.hidden =
    RESERVATIONS_PAUSED;

  button.addEventListener(
    "click",
    () => openReservation(product, link)
  );

  return button;

}

function createStatus(product, link) {

  const state =
    getReservationStatus(product, link);

  const status = element(
    "div",
    "status"
  );

  status.hidden = RESERVATIONS_PAUSED;

  if (state.reserved) {

    status.textContent =
      "Bereits vergeben";

    status.classList.add("reserved");

  } else if (state.blocked) {

    status.textContent =
      "Andere Variante bereits vergeben";

    status.classList.add("reserved");

  } else {

    status.textContent =
      "Noch verfügbar";

  }

  return status;

}

function countAvailableVariants(product) {

  return (product.links || []).filter(
    link =>
      getReservationStatus(
        product,
        link
      ).available
  ).length;

}

function openReservation(product, link) {

  if (
    RESERVATIONS_PAUSED ||
    !API_BASE
  ) {
    return;
  }

  const state =
    getReservationStatus(product, link);

  if (!state.available) {

    alert(
      "Dieser Wunsch ist nicht mehr verfügbar."
    );

    return;

  }

  selectedProduct = {

    id: link?.id || product.id,

    parentId: product.id,

    name:
      link?.label || product.name,

    reservationGroup:
      link?.reservationGroup ||
      product.reservationGroup ||
      null

  };

  document.getElementById("dialog-title")
    .textContent = selectedProduct.name;

  document.getElementById("reserve-error")
    .textContent = "";

  form.reset();

  dialog.showModal();

}


/* =========================================
   RESERVIERUNG SPEICHERN
   ========================================= */

form.addEventListener(
  "submit",
  async event => {

    event.preventDefault();

    if (
      RESERVATIONS_PAUSED ||
      !API_BASE ||
      !selectedProduct
    ) {
      return;
    }

    const button =
      document.getElementById(
        "reserve-submit"
      );

    button.disabled = true;

    button.textContent =
      "Wird gespeichert …";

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

      const result =
        await response.json();

      if (!response.ok) {

        throw new Error(
          result.error ||
          "Reservierung fehlgeschlagen."
        );

      }

      dialog.close();

      await loadReservations();

    } catch (error) {

      document.getElementById(
        "reserve-error"
      ).textContent = error.message;

    } finally {

      button.disabled = false;

      button.textContent =
        "Verbindlich reservieren";

    }

  }
);


/* =========================================
   RESERVIERUNGEN LADEN
   ========================================= */

async function loadReservations() {

  if (
    RESERVATIONS_PAUSED ||
    !API_BASE
  ) {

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

      reservations =
        await response.json();

    }

  } catch (error) {

    console.warn(
      "Reservierungen konnten nicht geladen werden.",
      error
    );

  }

  renderRoute();

}


/* =========================================
   INITIALISIERUNG
   ========================================= */

document.getElementById("close-dialog")
  .addEventListener("click", () => {

    dialog.close();

  });

searchEl.addEventListener(
  "input",
  renderWishlist
);

window.addEventListener(
  "popstate",
  renderRoute
);

loadReservations();
