const toggle = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-navigation");
const setOpen = (open) => {
  toggle.setAttribute("aria-expanded", String(open));
  navigation.dataset.open = String(open);
  toggle.dataset.menuOpen = String(open);
  toggle.setAttribute("aria-label", open ? toggle.dataset.closeLabel : toggle.dataset.openLabel);
};
toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));
navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) setOpen(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    setOpen(false);
    toggle.focus();
  }
});
document.querySelector("#site-language").addEventListener("change", (event) => {
  const alternate = document.querySelector(`footer a[hreflang="${event.target.value}"]`);
  const destination = new URL(alternate.href);
  destination.search = location.search;
  const trip = document.querySelector("#contact-tour");
  if (trip?.options.length) {
    if (trip.value) destination.searchParams.set("tour", trip.value);
    else destination.searchParams.delete("tour");
  }
  destination.hash = location.hash;
  location.assign(destination);
});

if (document.querySelector("#contact-form")) {
  const status = document.querySelector("#contact-status");
  status.hidden = false;
  try {
    const [{ siteUrl }, { loadCatalog }, { useTranslations }, { renderContactForm }] = await Promise.all([
      import("./site.js"), import("./data.js"), import("./translations.js"), import("./whatsapp.js"),
    ]);
    const [response, catalog] = await Promise.all([fetch(siteUrl("data/translations.json")), loadCatalog()]);
    if (!response.ok) throw new Error(`Could not load translations (HTTP ${response.status}).`);
    useTranslations(await response.json(), document.documentElement.lang);
    renderContactForm(catalog);
    document.querySelector("#contact-form").hidden = false;
    document.querySelector("#direct-inquiry")?.remove();
  } catch (error) {
    console.error("Could not initialize the inquiry form.", error);
    status.textContent = status.dataset.error;
    status.setAttribute("role", "alert");
  }
}
