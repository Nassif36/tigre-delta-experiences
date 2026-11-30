import { escapeHtml } from "./site.js";
import { getLanguage, localize, localizeLanguages, t } from "./translations.js";
import { renderImage } from "./media.js";
import { tourWhatsAppUrl } from "./whatsapp.js";
import { isValidGroupPrice } from "./data.js";

const h = escapeHtml;

export const experiencePath = (tour) => `experience/${tour.slug}/`;

function formatPrice(tour, amount) {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount < 0 ||
      typeof tour.currency !== "string" || !/^[A-Z]{3}$/.test(tour.currency)) {
    console.warn(`Invalid price or currency for experience ${tour.id}.`);
    return "";
  }
  try {
    return new Intl.NumberFormat(getLanguage(), { style: "currency", currency: tour.currency, currencyDisplay: "code" }).format(amount);
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    console.warn(`Invalid currency for experience ${tour.id}.`, error);
    return "";
  }
}

function priceLabels(tour) {
  if (tour.price === null || tour.price === undefined || tour.price === "") {
    const note = localize(tour.priceNote);
    return note ? [note] : [];
  }
  const price = formatPrice(tour, tour.price);
  if (!price) return [];
  const labels = [tour.priceUnit === "person" ? t("tour.perPerson", { price }) : price];
  if (tour.groupPrice != null) {
    const { minGuests, price: groupAmount } = tour.groupPrice;
    if (!isValidGroupPrice(tour)) {
      console.warn(`Invalid group price for experience ${tour.id}.`);
      return labels;
    }
    const groupPrice = formatPrice(tour, groupAmount);
    if (groupPrice) labels.push(t("tour.groupPrice", { count: minGuests, price: groupPrice }));
  }
  return labels;
}

function capacityLabel(tour) {
  return Number.isInteger(tour.capacity) && tour.capacity > 0
    ? t("tour.guestCount", { count: tour.capacity })
    : t("common.toBeConfirmed");
}

function valueOrPending(value) {
  return localize(value) || t("common.toBeConfirmed");
}

function categoryName(catalog, id) {
  return localize(catalog.categories.find((category) => category.id === id)?.name) || t("common.experience");
}

function tourCard(tour, catalog, base, siteUrl) {
  const title = localize(tour.title);
  const description = localize(tour.shortDescription);
  const prices = priceLabels(tour);
  const images = Array.isArray(tour.images) ? tour.images : [];
  const href = h(siteUrl(experiencePath(tour)));
  return `<article class="tour-card">
    <a class="tour-card-image" href="${href}" aria-label="${h(t("tour.viewNamed", { title }))}">${renderImage(images[0], t("tour.photoAlt", { title }), base)}</a>
    <div class="tour-card-body">
      <p class="card-kicker">${h(categoryName(catalog, tour.category))}</p>
      <h3><a href="${href}">${h(title)}</a></h3>
      ${description ? `<p class="tour-card-description">${h(description)}</p>` : ""}
      <div class="tour-card-meta"><span>${h(t("tour.duration"))}: ${h(valueOrPending(tour.duration))}</span><span>${h(t("tour.departure"))}: ${h(valueOrPending(tour.departureLocation))}</span><span>${h(t("tour.capacity"))}: ${h(capacityLabel(tour))}</span><span>${h(t("tour.languages"))}: ${h(localizeLanguages(tour.languages) || t("common.toBeConfirmed"))}</span></div>
      ${prices.length ? `<p class="tour-card-price">${prices.map((price, index) => `<span>${index === 0 ? `${h(t("tour.price"))}: ` : ""}${h(price)}</span>`).join("")}</p>` : ""}
      <a class="text-link" href="${href}"><span>${h(t("tour.viewDetails"))}</span><span aria-hidden="true">→</span></a>
    </div>
  </article>`;
}

function emptyState(title, body, linkText, link, heading = "h3") {
  return `<div class="empty-state"><${heading}>${h(title)}</${heading}><p>${h(body)}</p><a class="text-link" href="${h(link)}"><span>${h(linkText)}</span><span aria-hidden="true">→</span></a></div>`;
}

export function renderTourViews(document, catalog, tour, base, siteUrl) {
  const tourGrid = (items) => `<div class="tour-grid">${items.map((item) => tourCard(item, catalog, base, siteUrl)).join("")}</div>`;
  const featured = document.querySelector("#featured-tours");
  const guide = document.querySelector("#guide-tours");
  const results = document.querySelector("#catalog-results");
  const detail = document.querySelector("#experience-detail");

  if (featured) {
    const featuredTours = catalog.tours.filter((item) => item.featured === true);
    const tours = (featuredTours.length ? featuredTours : catalog.tours).slice(0, 3);
    featured.innerHTML = tours.length ? tourGrid(tours)
      : emptyState(t("catalog.featuredEmptyTitle"), t("catalog.featuredEmptyBody"), t("catalog.exploreCatalog"), siteUrl("experiences/"));
  }
  if (guide) {
    const tours = catalog.tours.filter((item) => !guide.dataset.category || item.category === guide.dataset.category);
    guide.innerHTML = tours.length ? tourGrid(tours)
      : emptyState(t("catalog.emptyTitle"), t("catalog.emptyBody"), t("catalog.learnDelta"), siteUrl("about-delta/"));
  }
  if (results) {
    results.innerHTML = catalog.tours.length ? tourGrid(catalog.tours)
      : emptyState(t("catalog.emptyTitle"), t("catalog.emptyBody"), t("catalog.learnDelta"), siteUrl("about-delta/"));
  }
  if (detail) renderExperience(detail, catalog, tour, base, siteUrl);
}

function renderList(items, ordered = false) {
  if (!Array.isArray(items) || !items.length) return `<p>${h(t("common.toBeConfirmed"))}</p>`;
  const values = items.map((item) => {
    if (item && typeof item === "object" && (item.title || item.description)) {
      const title = localize(item.title);
      const description = localize(item.description);
      return title || description ? `<li>${title ? `<strong>${h(title)}</strong>` : ""}${title && description ? " — " : ""}${h(description)}</li>` : "";
    }
    const text = localize(item);
    return text ? `<li>${h(text)}</li>` : "";
  }).filter(Boolean);
  if (!values.length) {
    console.warn("An experience contains an empty list.");
    return `<p>${h(t("common.toBeConfirmed"))}</p>`;
  }
  const tag = ordered ? "ol" : "ul";
  return `<${tag}>${values.join("")}</${tag}>`;
}

function detailSection(title, content) {
  return `<section><h2>${h(title)}</h2>${content}</section>`;
}

function renderExperience(element, catalog, tour, base, siteUrl) {
  const operator = catalog.operators.find((item) => item.id === tour.operatorId);
  const title = localize(tour.title);
  const description = localize(tour.shortDescription) || localize(tour.description) || t("tour.defaultDescription", { title });
  const prices = priceLabels(tour);
  const booking = tourWhatsAppUrl(tour, operator);
  const bookingLabel = tour.customInquiry === true ? t("tour.customBook") : t("tour.book");
  const images = Array.isArray(tour.images) ? tour.images : [];
  const facts = [
    [t("tour.location"), valueOrPending(tour.location)],
    [t("tour.duration"), valueOrPending(tour.duration)],
    [t("tour.departure"), valueOrPending(tour.departureLocation)],
    [t("tour.languages"), localizeLanguages(tour.languages) || t("common.toBeConfirmed")],
    [t("tour.capacity"), capacityLabel(tour)],
    [t("tour.price"), prices.join("\n") || t("common.toBeConfirmed")],
  ];
  const faqs = Array.isArray(tour.faq) ? tour.faq.filter((item) => localize(item?.question) && localize(item?.answer)) : [];
  const faqMarkup = faqs.length
    ? `<div class="faq-list">${faqs.map((item) => `<details><summary><span>${h(localize(item.question))}</span><span class="faq-icon" aria-hidden="true">+</span></summary><p>${h(localize(item.answer))}</p></details>`).join("")}</div>`
    : `<p>${h(t("common.toBeConfirmed"))}</p>`;

  element.innerHTML = `
    <section class="page-hero"><div class="container">
      <nav class="breadcrumbs" aria-label="${h(t("common.breadcrumb"))}"><a href="${h(siteUrl())}">${h(t("nav.home"))}</a><span aria-hidden="true">/</span><a href="${h(siteUrl("experiences/"))}">${h(t("nav.experiences"))}</a><span aria-hidden="true">/</span><span aria-current="page">${h(title)}</span></nav>
      <p class="eyebrow"><span class="eyebrow-line"></span><span>${h(categoryName(catalog, tour.category))}</span></p>
      <h1 class="page-title">${h(title)}</h1><p class="page-lede">${h(description)}</p>
    </div></section>
    <section class="content-section"><div class="container detail-layout">
      <div class="detail-main prose">
        <div class="detail-gallery">${images.length ? images.map((image, index) => renderImage(image, t("tour.photoAlt", { title }), base, index === 0)).join("") : '<div class="image-placeholder" aria-hidden="true">Tigre Delta</div>'}</div>
        ${detailSection(t("tour.overview"), `<p>${h(valueOrPending(tour.description))}</p>`)}
        ${tour.highlights?.length ? detailSection(t("tour.highlights"), renderList(tour.highlights)) : ""}
        ${tour.itinerary?.length ? detailSection(t("tour.itinerary"), renderList(tour.itinerary, true)) : ""}
        ${tour.included?.length ? detailSection(t("tour.included"), renderList(tour.included)) : ""}
        ${tour.excluded?.length ? detailSection(t("tour.excluded"), renderList(tour.excluded)) : ""}
        ${localize(tour.meetingPoint) ? detailSection(t("tour.meeting"), `<p>${h(localize(tour.meetingPoint))}</p>`) : ""}
        ${localize(tour.cancellationPolicy) ? detailSection(t("tour.cancellation"), `<p>${h(localize(tour.cancellationPolicy))}</p>`) : ""}
        ${faqs.length ? detailSection(t("tour.faq"), faqMarkup) : ""}
      </div>
      <aside class="booking-panel" aria-label="${h(t("tour.booking"))}">
        <h2>${h(t("tour.booking"))}</h2>
        <dl class="detail-facts">${facts.map(([label, value]) => `<div><dt>${h(label)}</dt><dd>${h(value)}</dd></div>`).join("")}</dl>
        ${booking ? `<a class="button button-dark" href="${h(booking)}" target="_blank" rel="noopener noreferrer"><span>${h(bookingLabel)}</span><span aria-hidden="true">↗</span></a><p class="form-note">${h(t("tour.bookingNote"))}</p>` : `<p class="form-note">${h(t("tour.contactPending"))}</p>`}
      </aside>
    </div></section>`;
}
