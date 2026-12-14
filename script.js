// ===== CONFIGURATION SUPABASE SLEY SHOP =====

const SUPABASE_URL = "https://jiooniyzkppzlhhoxcrp.supabase.co";
const SUPABASE_KEY = "sb_publishable_R-ukhp-6fHGJFMGy_7eFPA_QnkWodGJ";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_KEY
);

const WHATSAPP = "243995622752";
const TAUX = 2300;

let products = [];
let cart = [];

// ===== OUTILS =====

function formatFC(price) {
  return (Number(price) * TAUX).toLocaleString("fr-FR") + " FC";
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function convertProduct(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category || "Accessoires",
    price: Number(row.price_usd),
    image: row.image_url || "",
    images_urls: Array.isArray(row.images_urls) ? row.images_urls : [],
    description: row.description || "",
    emoji: "🛍️"
  };
}

// ===== CHARGER LES PRODUITS =====

async function loadProducts() {
  const { data, error } = await supabaseClient
    .from("products")
    .select("*")
    .order("id", { ascending: true });

  if (error) {
    console.error(error);
    alert("Impossible de charger les produits. Vérifie ta connexion.");
    return;
  }

  products = data.map(convertProduct);
  renderProducts();
  renderAdminProducts();
}

// ===== AFFICHER LES PRODUITS =====

function renderProducts() {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;

  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");

  const search = searchInput ? searchInput.value.toLowerCase() : "";
  const category = categoryFilter ? categoryFilter.value : "Tous";

  const filtered = products.filter(product =>
    product.name.toLowerCase().includes(search) &&
    (category === "Tous" || product.category === category)
  );

  if (filtered.length === 0) {
  grid.innerHTML = `
    <div class="empty-category">
      <span>🛍️</span>
      <h3>De nouveaux articles arrivent bientôt !</h3>
      <p>Cette catégorie sera bientôt enrichie avec de belles nouveautés.</p>
    </div>
  `;
  return;
}

  grid.innerHTML = filtered.map(product => {
    const images = Array.isArray(product.images_urls) && product.images_urls.length
      ? product.images_urls.slice(0, 4)
      : product.image ? [product.image] : [];

    return `
      <article class="product-card">
        <div class="product-image">
          ${images.length
        ? images.map((url, index) => `
                <img
                  class="product-slide ${index === 0 ? "active" : ""}"
                  src="${escapeHTML(url)}"
                  alt="${escapeHTML(product.name)}"
                  onerror="this.style.display='none'">
              `).join("")
        : `<span class="product-emoji">${product.emoji || "🛍️"}</span>`
      }
        </div>

        <div class="product-info">
          <h3>${escapeHTML(product.name)}</h3>
          <p class="product-category">${escapeHTML(product.category)}</p>
          <p class="product-description">${escapeHTML(product.description || "")}</p>
          <p class="product-price">${product.price.toLocaleString("en-US")} $</p>
          <p class="product-fc">${formatFC(product.price)}</p>

          <button class="add-button" onclick="addToCart(${product.id})">
            Ajouter au panier
          </button>

          <button class="details-button" onclick="showProductDetails(${product.id})">
            Voir les détails
          </button>
        </div>
      </article>
    `;
  }).join("");

  if (window.sleyImageTimer) {
    clearInterval(window.sleyImageTimer);
  }

  window.sleyImageTimer = setInterval(() => {
    document.querySelectorAll(".product-image").forEach(container => {
      const slides = container.querySelectorAll(".product-slide");
      if (slides.length < 2) return;

      let active = Array.from(slides).findIndex(slide =>
        slide.classList.contains("active")
      );

      slides[active]?.classList.remove("active");
      slides[(active + 1) % slides.length].classList.add("active");
    });
  }, 3000);
}

// SELECTION DES CATEGORIES
function selectCategory(category, selectedCard) {
  const filter = document.getElementById("categoryFilter");
  if (!filter) return;

  filter.value = category;

  document.querySelectorAll(".category-card").forEach(card => {
    card.classList.remove("active");
  });

  selectedCard.classList.add("active");

  renderProducts();

  document.getElementById("productsGrid")?.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}
// SYNCHRONISER LES CARTES ET LE FILTRE
function syncCategorySelection() {
  const filter = document.getElementById("categoryFilter");
  if (!filter) return;

  const category = filter.value;

  document.querySelectorAll(".category-card").forEach(card => {
    card.classList.remove("active");

    if (card.getAttribute("onclick")?.includes(`'${category}'`)) {
      card.classList.add("active");
    }
  });
}
// ===== SUGGESTIONS DE RECHERCHE =====

function showSearchSuggestions() {
  const input = document.getElementById("searchInput");
  const suggestions = document.getElementById("searchSuggestions");

  if (!input || !suggestions) return;

  const search = input.value.trim().toLowerCase();

  if (!search) {
    suggestions.hidden = true;
    suggestions.innerHTML = "";
    return;
  }

  const matches = products.filter(product =>
    product.name.toLowerCase().includes(search) ||
    (product.category || "").toLowerCase().includes(search) ||
    (product.description || "").toLowerCase().includes(search)
  ).slice(0, 5);

  if (matches.length === 0) {
    suggestions.hidden = true;
    suggestions.innerHTML = "";
    return;
  }

  suggestions.innerHTML = matches.map((product, index) => `
    <button
      type="button"
      class="search-suggestion"
      onclick="selectSearchSuggestion(${index})">
      🔍 ${escapeHTML(product.name)}
      <span>${escapeHTML(product.category || "")}</span>
    </button>
  `).join("");

  suggestions.hidden = false;
}

function selectSearchSuggestion(index) {
  const input = document.getElementById("searchInput");
  const suggestions = document.getElementById("searchSuggestions");

  const search = input.value.trim().toLowerCase();

  const matches = products.filter(product =>
    product.name.toLowerCase().includes(search) ||
    (product.category || "").toLowerCase().includes(search) ||
    (product.description || "").toLowerCase().includes(search)
  ).slice(0, 5);

  if (!matches[index]) return;

  input.value = matches[index].name;
  suggestions.hidden = true;

  renderProducts();
}
// ===== PANIER =====


function addToCart(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  const existing = cart.find(item => item.id === id);

  if (existing) {
    existing.quantity++;
  } else {
    cart.push({ ...product, quantity: 1 });
  }

  updateCart();
}

function removeFromCart(id) {
  cart = cart.filter(item => item.id !== id);
  updateCart();
}
function clearCart() {
  if (cart.length === 0) return;

  if (!confirm("Voulez-vous vraiment vider tout le panier ?")) {
    return;
  }

  cart = [];
  updateCart();
}
function changeCartQuantity(id, change) {
  const item = cart.find(item => item.id === id);

  if (!item) return;

  item.quantity += change;

  if (item.quantity <= 0) {
    removeFromCart(id);
    return;
  }

  updateCart();
}

function updateCart() {
  const countElement = document.getElementById("cartCount");
  const container = document.getElementById("cartItems");
  const totalElement = document.getElementById("cartTotal");

  const count = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (countElement) countElement.textContent = count;

  if (container) {
    if (cart.length === 0) {
      container.innerHTML = "<p>Votre panier est vide.</p>";
    } else {
      container.innerHTML = cart.map(item => `
        <div class="cart-item">
          <div>
            <strong>${escapeHTML(item.name)}</strong><br>
            ${item.price} $ × ${item.quantity}
          </div>

          <div class="cart-quantity">
            <button onclick="changeCartQuantity(${item.id}, -1)">−</button>
            <span>${item.quantity}</span>
            <button onclick="changeCartQuantity(${item.id}, 1)">+</button>
          </div>

          <button onclick="removeFromCart(${item.id})">Supprimer</button>
        </div>
      `).join("");
    }
  }

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  if (totalElement) {
    totalElement.textContent =
      `Total : ${total.toLocaleString("en-US")} $ | ${formatFC(total)}`;
  }
}

function toggleCart() {
  document.getElementById("cartPanel")?.classList.toggle("active");
  document.getElementById("cartOverlay")?.classList.toggle("active");
}

// ===== COMMANDES WHATSAPP =====

async function checkout() {
  if (cart.length === 0) {
    alert("Votre panier est vide !");
    return;
  }

  const name = document.getElementById("customerName").value.trim();
  const phone = document.getElementById("customerPhone").value.trim();
  const payment = document.getElementById("paymentMethod").value;

  if (!name || !phone) {
    alert("Veuillez remplir votre nom et votre numéro de téléphone.");
    return;
  }

  const { data: userData } =
    await supabaseClient.auth.getUser();

  const user = userData?.user || null;

  const total = cart.reduce(
    (sum, item) => sum + item.price * item.quantity, 0
  );

  const items = cart.map(item => ({
    name: item.name,
    price: Number(item.price),
    quantity: Number(item.quantity)
  }));

  const whatsappWindow = window.open("about:blank", "_blank");

  const { error } = await supabaseClient
    .from("orders")
    .insert({
      user_id: user ? user.id : null,
      customer_name: name,
      customer_phone: phone,
      payment_method: payment,
      items: items,
      total: total,
      status: "En attente"
    });

  if (error) {
    if (whatsappWindow) whatsappWindow.close();
    alert("Erreur lors de l'enregistrement : " + error.message);
    return;
  }

  let message = `Bonjour SLEY SHOP ! Je souhaite passer une commande.\n\n`;
  message += `Nom : ${name}\nTéléphone : ${phone}\n`;
  message += `Moyen de paiement : ${payment}\n\nMES PRODUITS :\n`;

  items.forEach(item => {
    message += `- ${item.name} x${item.quantity} : ${item.price * item.quantity} $\n`;
  });

  message += `\nTOTAL : ${total} $ (${formatFC(total)})`;
  message += "\nMerci de confirmer la disponibilité et les modalités de paiement.";

  const whatsappURL =
    `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(message)}`;

  if (whatsappWindow) {
    whatsappWindow.location.href = whatsappURL;
  } else {
    alert("Commande enregistrée ! Ouvrez WhatsApp pour terminer.");
  }
}

// ===== CONNEXION ADMINISTRATEUR SUPABASE =====

async function loginAdmin() {
  const email = document.getElementById("adminEmail").value.trim();
  const password = document.getElementById("adminPassword").value;
  const message = document.getElementById("adminMessage");

  if (!email || !password) {
    message.textContent = "Entre ton adresse e-mail et ton mot de passe.";
    return;
  }

  message.textContent = "Connexion en cours...";

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    message.textContent = "Connexion refusée : " + error.message;
    return;
  }
  if (data.user.email.toLowerCase() !== "kwelethara12@gmail.com") {
    await supabaseClient.auth.signOut();
    message.textContent = "Accès réservé à l'administrateur.";
    return;
  }

  document.querySelector(".admin-login").classList.add("hidden");
  document.getElementById("adminPanel").classList.remove("hidden");

  message.textContent = "";
  await loadProducts();
  await loadAdminOrders();

  alert("Bienvenue dans l'administration SLEY SHOP !");
}

async function logoutAdmin() {
  await supabaseClient.auth.signOut();

  document.getElementById("adminPanel").classList.add("hidden");
  document.querySelector(".admin-login").classList.remove("hidden");

  document.getElementById("adminPassword").value = "";
  document.getElementById("adminMessage").textContent = "";
}

// ===== VÉRIFIER LA SESSION ADMIN =====

async function checkAdminSession() {
  const login = document.querySelector(".admin-login");
  const panel = document.getElementById("adminPanel");

  if (!login || !panel) return;

  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    console.error("Erreur session admin :", error.message);
    return;
  }

  const user = data.session?.user;

  const isAdmin =
    user?.email?.toLowerCase() === "kwelethara12@gmail.com";

  if (isAdmin) {
    login.classList.add("hidden");
    panel.classList.remove("hidden");

    await loadProducts();
    await loadAdminOrders();
  } else {
    panel.classList.add("hidden");
    login.classList.remove("hidden");
  }

  supabaseClient.auth.onAuthStateChange((event, session) => {
    const adminConnected =
      session?.user?.email?.toLowerCase() === "kwelethara12@gmail.com";

    if (adminConnected) {
      login.classList.add("hidden");
      panel.classList.remove("hidden");
    } else {
      panel.classList.add("hidden");
      login.classList.remove("hidden");
    }
  });
}

// ===== AJOUTER UN PRODUIT =====

async function addProduct() {
  const name = document.getElementById("adminName").value.trim();
  const description = document.getElementById("adminDescription").value.trim();
  const category = document.getElementById("adminCategory").value;
  const price = Number(document.getElementById("adminPrice").value);
  const image = document.getElementById("adminImage").value.trim();

  const fileInput = document.getElementById("adminImages");
  const files = Array.from(fileInput.files);

  if (!name || !Number.isFinite(price) || price <= 0) {
    alert("Entre un nom et un prix valide.");
    return;
  }

  if (files.length + (image ? 1 : 0) > 4) {
    alert("Maximum 4 photos par produit.");
    return;
  }

  if (files.some(file => !file.type.startsWith("image/"))) {
    alert("Sélectionne uniquement des images.");
    return;
  }

  const uploadedUrls = [];

  for (const file of files) {
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "-");
    const filePath = `${Date.now()}-${crypto.randomUUID()}-${safeName}`;

    const { error: uploadError } = await supabaseClient
      .storage
      .from("product-images")
      .upload(filePath, file);

    if (uploadError) {
      alert("Erreur d'envoi de la photo : " + uploadError.message);
      return;
    }

    const { data } = supabaseClient
      .storage
      .from("product-images")
      .getPublicUrl(filePath);

    uploadedUrls.push(data.publicUrl);
  }

  const imageUrls = image
    ? [image, ...uploadedUrls]
    : uploadedUrls;

  const { error } = await supabaseClient
    .from("products")
    .insert({
      name,
      category,
      price_usd: price,
      image_url: imageUrls[0] || "",
      images_urls: imageUrls,
      description
    });

  if (error) {
    alert("Erreur : " + error.message);
    return;
  }

  document.getElementById("adminName").value = "";
  document.getElementById("adminDescription").value = "";
  document.getElementById("adminPrice").value = "";
  document.getElementById("adminImage").value = "";
  fileInput.value = "";

  await loadProducts();

  alert("Produit ajouté avec succès !");
}

// ===== AFFICHER LES PRODUITS ADMIN =====

function renderAdminProducts() {
  const container = document.getElementById("adminProducts");
  if (!container) return;

  container.innerHTML = products.map(product => `
    <div class="admin-product">
      <span>
        <strong>${escapeHTML(product.name)}</strong><br>
        ${product.price} $
      </span>
      <div>
        <button onclick="editProduct(${product.id})">Modifier</button>
        <button onclick="deleteProduct(${product.id})">Supprimer</button>
      </div>
    </div>
  `).join("");
}

// ===== MODIFIER UN PRODUIT =====

async function editProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;

  const newName = prompt("Nouveau nom :", product.name);
  if (newName === null || !newName.trim()) return;

  const newPrice = prompt("Nouveau prix en dollars :", product.price);
  if (newPrice === null || newPrice.trim() === "") return;

  const price = Number(newPrice);

  if (!Number.isFinite(price) || price <= 0) {
    alert("Entre un prix valide.");
    return;
  }

  const { error } = await supabaseClient
    .from("products")
    .update({
      name: newName.trim(),
      price_usd: price
    })
    .eq("id", id);

  if (error) {
    alert("Erreur : " + error.message);
    return;
  }

  await loadProducts();
  updateCart();
  alert("Produit modifié avec succès !");
}

// ===== SUPPRIMER UN PRODUIT =====

async function deleteProduct(id) {
  if (!confirm("Voulez-vous vraiment supprimer ce produit ?")) return;

  const { error } = await supabaseClient
    .from("products")
    .delete()
    .eq("id", id);

  if (error) {
    alert("Erreur : " + error.message);
    return;
  }

  products = products.filter(product => product.id !== id);
  cart = cart.filter(item => item.id !== id);

  renderProducts();
  renderAdminProducts();
  updateCart();

  alert("Produit supprimé !");
}

// ===== DÉMARRAGE DU SITE =====

document.addEventListener("DOMContentLoaded", async () => {
  await loadProducts();
  updateCart();
  await checkAdminSession();

  document.getElementById("searchInput")?.addEventListener("input", renderProducts);
  document.getElementById("categoryFilter")?.addEventListener("change", renderProducts);
});

function showProductDetails(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  const message = `Bonjour SLEY SHOP ! Je souhaite commander : ${product.name}. Prix : ${product.price} $.`;
const images = Array.isArray(product.images_urls) && product.images_urls.length
  ? product.images_urls.slice(0, 4)
  : product.image ? [product.image] : [];

window.detailImages = images;
window.currentDetailImageIndex = 0;
  const oldModal = document.getElementById("productDetailsModal");
  if (oldModal) oldModal.remove();

  const modal = document.createElement("div");
  modal.id = "productDetailsModal";

  modal.innerHTML = `
    <div style="
      position:fixed;
      inset:0;
      background:rgba(0,0,0,0.85);
      z-index:9999;
      display:flex;
      justify-content:center;
      align-items:center;
      padding:20px;
      overflow:auto;
    ">
      <div style="
       background:white;
color:#222;
position:relative;
max-width:500px;
width:100%;
max-height:90vh;
overflow-y:auto;
box-sizing:border-box;
padding:55px 20px 20px;
border-radius:18px;
text-align:center;
      ">
        <button class="detail-close" onclick="closeProductDetails()" aria-label="Fermer">
  ✕
</button>
        <h2>${escapeHTML(product.name)}</h2>

       <div class="detail-gallery">
  ${images.length
    ? `
      <img
        id="detailMainImage"
        src="${escapeHTML(images[0])}"
        alt="${escapeHTML(product.name)}">

      ${images.length > 1 ? `
        <button class="detail-arrow detail-prev"
          onclick="changeDetailImage(-1)">❮</button>

        <button class="detail-arrow detail-next"
          onclick="changeDetailImage(1)">❯</button>

        <div class="detail-counter" id="detailImageCounter">
          1 / ${images.length}
        </div>
      ` : ""}
    `
    : `<div class="detail-emoji">${product.emoji || "🛍️"}</div>`
  }
</div>
        <p><strong>Catégorie :</strong>
          ${escapeHTML(product.category)}</p>

        <p><strong>Description :</strong></p>
        <p>${escapeHTML(product.description || "Aucune description disponible.")}</p>

        <h3>${product.price.toLocaleString("en-US")} $</h3>
        <p>${formatFC(product.price)}</p>
<button
  class="add-button detail-add-button"
  onclick="addToCart(${product.id}); closeProductDetails();">
  🛒 Ajouter au panier
</button>
        <a href="https://wa.me/243995622752?text=${encodeURIComponent(message)}"
          target="_blank"
          style="
            display:block;
            background:#25D366;
            color:white;
            padding:14px;
            border-radius:8px;
            text-decoration:none;
            font-weight:bold;
          ">
          Acheter sur WhatsApp
        </a>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  console.log("Bouton panier présent :", modal.querySelector(".detail-add-button"));
}
// CHANGER LES PHOTOS DU PRODUIT
function changeDetailImage(direction) {
  if (!window.detailImages || window.detailImages.length < 2) return;

  window.currentDetailImageIndex =
    (window.currentDetailImageIndex + direction + window.detailImages.length)
    % window.detailImages.length;

  const image = document.getElementById("detailMainImage");
  const counter = document.getElementById("detailImageCounter");

  if (image) {
    image.src = window.detailImages[window.currentDetailImageIndex];
  }

  if (counter) {
    counter.textContent =
      `${window.currentDetailImageIndex + 1} / ${window.detailImages.length}`;
  }
}
function closeProductDetails() {
  document.getElementById("productDetailsModal")?.remove();
}
// Afficher l'administration uniquement avec l'adresse spéciale
function updateAdminVisibility() {
  const adminSection = document.getElementById("admin");

  if (!adminSection) return;

  adminSection.style.display =
    window.location.hash === "#admin" ? "block" : "none";
}
window.addEventListener("hashchange", updateAdminVisibility);

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", updateAdminVisibility);
} else {
  updateAdminVisibility();
}
// Ouvrir et fermer l'espace client
function openCustomerAccount() {
  document.getElementById("customerAccount").classList.remove("hidden");
}

function closeCustomerAccount() {
  document.getElementById("customerAccount").classList.add("hidden");
}

// Créer un compte client
async function registerCustomer() {
  const email = document.getElementById("registerEmail").value.trim();
  const password = document.getElementById("registerPassword").value;
  const message = document.getElementById("customerMessage");

  if (!email || !password) {
    message.textContent = "Remplissez votre e-mail et votre mot de passe.";
    return;
  }

  if (password.length < 6) {
    message.textContent = "Le mot de passe doit contenir au moins 6 caractères.";
    return;
  }

  message.textContent = "Création du compte en cours...";

  const { error } = await supabaseClient.auth.signUp({
    email,
    password
  });

  if (error) {
    message.textContent = "Erreur : " + error.message;
    return;
  }

  message.textContent =
    "Compte créé ! Vérifiez votre e-mail si une confirmation est demandée.";
}

// Connexion client
async function loginCustomer() {
  const email = document.getElementById("customerEmail").value.trim();
  const password = document.getElementById("customerPassword").value;
  const message = document.getElementById("customerMessage");
  const dashboard = document.getElementById("customerDashboard");
  const forms = document.querySelector(".customer-forms");

  if (!email || !password) {
    message.textContent = "Entrez votre e-mail et votre mot de passe.";
    return;
  }

  message.textContent = "Connexion en cours...";

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    message.textContent = "Connexion refusée : " + error.message;
    return;
  }

  document.getElementById("dashboardEmail").textContent = data.user.email;

  forms.classList.add("hidden");
  dashboard.classList.remove("hidden");
  loadCustomerOrders();
  loadCustomerRequests();

  message.textContent = "Bienvenue dans votre compte SLEY-SHOP !";
}


async function logoutCustomer() {
  const message = document.getElementById("customerMessage");

  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    message.textContent = "Erreur lors de la déconnexion : " + error.message;
    return;
  }

  document.getElementById("customerDashboard").classList.add("hidden");
  document.querySelector(".customer-forms").classList.remove("hidden");

  document.getElementById("customerEmail").value = "";
  document.getElementById("customerPassword").value = "";
  document.getElementById("dashboardEmail").textContent = "Adresse e-mail";

  message.textContent = "Vous êtes déconnecté.";
}

// ===== HISTORIQUE DES COMMANDES CLIENT =====

async function loadCustomerOrders() {
  const container = document.getElementById("customerOrders");

  if (!container) return;

  container.textContent = "Chargement de vos commandes...";

  const { data, error } = await supabaseClient
    .from("orders")
    .select("id, total, status, created_at, payment_method, items")
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "Erreur : " + error.message;
    console.error("Erreur commandes :", error);
    return;
  }

  const ordersCounter = document.getElementById("ordersCount");

  if (ordersCounter) {
    ordersCounter.textContent = data.length;
  }

  container.innerHTML = "";

  if (!data || data.length === 0) {
    container.textContent = "Vous n'avez pas encore de commande.";
    return;
  }

  data.forEach(order => {
    const card = document.createElement("div");
    card.className = "order-card";

    const title = document.createElement("h4");
    title.textContent = "Commande #" + order.id;

    const products = document.createElement("p");
    products.textContent = "Produits : " + (order.items || []).map(item =>
      `${item.name} x${item.quantity} — ${Number(item.price).toLocaleString("fr-FR")} $ / unité — Sous-total : ${(Number(item.price) * Number(item.quantity)).toLocaleString("fr-FR")} $`
    ).join(" | ");

    const payment = document.createElement("p");
    payment.textContent = "Paiement : " + (order.payment_method || "Non renseigné");

    const total = document.createElement("p");
    total.textContent = "Total : " +
      Number(order.total).toLocaleString("fr-FR") + " $ (" +
      (Number(order.total) * 2300).toLocaleString("fr-FR") + " FC)";

    const status = document.createElement("span");
    status.className = "status-badge";
    status.textContent = order.status || "En attente";

    const date = document.createElement("p");
    date.textContent = "Date : " +
      new Date(order.created_at).toLocaleString("fr-FR");

    card.append(title, products, payment, total, status, date);
    container.appendChild(card);
  });
}


// ===== HISTORIQUE DES DEMANDES PERSONNALISÉES =====

async function loadCustomerRequests() {
  const container = document.getElementById("customerRequests");

  if (!container) return;

  container.textContent = "Chargement de vos demandes...";

  const { data, error } = await supabaseClient
    .from("custom_requests")
    .select("id, title, description, status, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "Impossible de charger vos demandes.";
    console.error("Erreur demandes :", error);
    return;
  }

  const requestsCounter = document.getElementById("requestsCount");

  if (requestsCounter) {
    requestsCounter.textContent = data.length;
  }

  container.innerHTML = "";

  if (!data || data.length === 0) {
    container.textContent = "Vous n'avez pas encore de demande personnalisée.";
    return;
  }

  data.forEach(request => {
    const card = document.createElement("div");
    card.className = "request-card";

    const title = document.createElement("h4");
    title.textContent = request.title;

    const description = document.createElement("p");
    description.textContent = request.description || "Aucune description.";

    const status = document.createElement("span");
    status.className = "status-badge";

    const requestStatus = (request.status || "En attente").toLowerCase();

    if (requestStatus === "en attente") {
      status.classList.add("status-pending");
    } else if (requestStatus === "en préparation") {
      status.classList.add("status-preparing");
    } else if (requestStatus === "en cours") {
      status.classList.add("status-progress");
    } else if (requestStatus === "terminée") {
      status.classList.add("status-completed");
    }

    status.textContent = request.status || "En attente";

    const date = document.createElement("p");
    date.textContent = new Date(request.created_at).toLocaleDateString("fr-FR");

    card.append(title, description, status, date);
    container.appendChild(card);
  });
}


// ===== RESTAURER LA SESSION CLIENT =====

async function restoreCustomerSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error || !data.session) {
    return;
  }

  const user = data.session.user;

  document.getElementById("dashboardEmail").textContent = user.email;

  document.querySelector(".customer-forms").classList.add("hidden");
  document.getElementById("customerDashboard").classList.remove("hidden");

  loadCustomerOrders();
  loadCustomerRequests();
}
async function submitCustomRequest() {
  const title = document.getElementById("requestTitle").value.trim();
  const description = document.getElementById("requestDescription").value.trim();
  const message = document.getElementById("requestMessage");

  if (!title) {
    message.textContent = "Entre le nom de l'article souhaité.";
    return;
  }

  const { data: { user }, error: userError } =
    await supabaseClient.auth.getUser();

  if (userError || !user) {
    message.textContent = "Connecte-toi pour envoyer une demande.";
    return;
  }

  message.textContent = "Envoi en cours...";

  const { error } = await supabaseClient
    .from("custom_requests")
    .insert({
      user_id: user.id,
      title: title,
      description: description
    });

  if (error) {
    message.textContent = "Erreur : " + error.message;
    console.error("Erreur demande :", error);
    return;
  }

  document.getElementById("requestTitle").value = "";
  document.getElementById("requestDescription").value = "";

  message.textContent = "Ta demande a bien été envoyée !";

  await loadCustomerRequests();
}
document.addEventListener("DOMContentLoaded", function () {
  restoreCustomerSession();
});
function returnToHome() {
  document.getElementById("customerAccount").classList.add("hidden");

  window.location.hash = "accueil";


  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// CHARGEMENT DES COMMANDES DANS L'ADMINISTRATION
async function loadAdminOrders() {
  const container = document.getElementById("adminOrders");

  if (!container) return;

  container.textContent = "Chargement des commandes...";

  const { data, error } = await supabaseClient
    .from("orders")
    .select("id, customer_name, customer_phone, payment_method, items, total, status, created_at")
    .eq("archived", false)
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "Erreur : " + error.message;
    return;
  }

  container.innerHTML = "";
  // STATISTIQUES ADMINISTRATEUR
  const totalOrders = (data || []).length;

  const pendingOrders = (data || []).filter(
    order => order.status === "En attente"
  ).length;

  const deliveredOrders = (data || []).filter(
    order => order.status === "Livrée"
  ).length;

  const revenue = (data || [])
    .filter(order => order.status !== "Annulée")
    .reduce((sum, order) => sum + Number(order.total || 0), 0);

  document.getElementById("adminTotalOrders").textContent = totalOrders;
  document.getElementById("adminPendingOrders").textContent = pendingOrders;
  document.getElementById("adminDeliveredOrders").textContent = deliveredOrders;
  document.getElementById("adminRevenue").textContent =
    revenue.toLocaleString("fr-FR") + " $";
  document.getElementById("adminRevenueFC").textContent =
    (revenue * 2300).toLocaleString("fr-FR") + " FC";

  if (!data || data.length === 0) {
    container.textContent = "Aucune commande pour le moment.";
    return;
  }

  data.forEach(order => {
    const card = document.createElement("div");
    card.className = "admin-order-card";

    const title = document.createElement("h4");
    title.textContent = "Commande #" + order.id;

    const customer = document.createElement("p");
    customer.textContent = "Client : " + (order.customer_name || "Non renseigné");

    const phone = document.createElement("p");
    phone.textContent = "Téléphone : " + (order.customer_phone || "Non renseigné");

    const payment = document.createElement("p");
    payment.textContent = "Paiement : " + (order.payment_method || "Non renseigné");

    const products = document.createElement("p");
    products.textContent = "Produits : " + (order.items || []).map(item =>
      `${item.name} x${item.quantity} — ${Number(item.price).toLocaleString("fr-FR")} $ / unité — Sous-total : ${(Number(item.price) * Number(item.quantity)).toLocaleString("fr-FR")} $`
    ).join(" | ");

    const total = document.createElement("p");
    total.textContent = "Total : " + Number(order.total).toLocaleString("fr-FR") + " $ (" + (Number(order.total) * 2300).toLocaleString("fr-FR") + " FC)";

    const date = document.createElement("p");
    date.textContent = "Date : " + new Date(order.created_at).toLocaleString("fr-FR");

    const status = document.createElement("select");

    ["En attente", "Confirmée", "Expédiée", "Livrée", "Annulée"].forEach(value => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = value;
      status.appendChild(option);
    });

    status.value = order.status || "En attente";

    status.addEventListener("change", async () => {
      await updateAdminOrderStatus(order.id, status.value);
    });

    card.append(title, customer, phone, payment, products, total, date, status);

    if (order.status === "Livrée") {
      const archiveButton = document.createElement("button");
      archiveButton.textContent = "📁 Archiver cette commande";
      archiveButton.className = "main-button";

      archiveButton.addEventListener("click", async () => {
        await archiveAdminOrder(order.id);
      });

      card.appendChild(archiveButton);
    }
    container.appendChild(card);
  });
}
// ARCHIVER UNE COMMANDE LIVRÉE
async function archiveAdminOrder(orderId) {
  const confirmation = confirm(
    "Veux-tu vraiment archiver cette commande ?"
  );

  if (!confirmation) return;

  const { error } = await supabaseClient
    .from("orders")
    .update({
      archived: true,
      archived_at: new Date().toISOString()
    })
    .eq("id", orderId)
    .eq("status", "Livrée");

  if (error) {
    alert("Erreur lors de l'archivage : " + error.message);
    return;
  }

  alert("Commande archivée avec succès !");

  await loadAdminOrders();
}
// MODIFICATION DU STATUT D'UNE COMMANDE
async function updateAdminOrderStatus(orderId, newStatus) {
  const { error } = await supabaseClient
    .from("orders")
    .update({ status: newStatus })
    .eq("id", orderId);

  if (error) {
    alert("Erreur : " + error.message);
    return;
  }

  alert("Statut de la commande mis à jour !");

  await loadAdminOrders();
}
// OUVRIR ET FERMER LES ARCHIVES
async function toggleAdminArchive() {
  const container = document.getElementById("adminArchivedOrders");
  const button = document.getElementById("archiveToggleButton");

  if (!container || !button) {
    alert("Erreur : élément des archives introuvable.");
    return;
  }

  if (container.hidden) {
    container.hidden = false;
    button.textContent = "📁 Cacher les archives";
    await loadAdminArchivedOrders();
  } else {
    container.hidden = true;
    button.textContent = "📁 Voir les archives";
  }
}
async function loadAdminArchivedOrders() {
  const container = document.getElementById("adminArchivedOrders");

  container.textContent = "Chargement des archives...";

  const { data, error } = await supabaseClient
    .from("orders")
    .select("id, customer_name, customer_phone, total, status, created_at, archived_at")
    .eq("archived", true)
    .order("created_at", { ascending: false });

  if (error) {
    container.textContent = "Erreur : " + error.message;
    return;
  }

  container.innerHTML = "";

  if (!data || data.length === 0) {
    container.textContent = "Aucune commande archivée.";
    return;
  }

  data.forEach(order => {
    const card = document.createElement("div");
    card.className = "admin-order-card";

    card.innerHTML = `
      <h4>Commande #${order.id}</h4>
      <p>Client : ${order.customer_name || "Non renseigné"}</p>
      <p>Téléphone : ${order.customer_phone || "Non renseigné"}</p>
      <p>Total : ${Number(order.total).toLocaleString("fr-FR")} $</p>
      <p>Statut : ${order.status}</p>
      <p>Date : ${new Date(order.created_at).toLocaleString("fr-FR")}</p>
    `;

    // BOUTON RESTAURER
    const restoreButton = document.createElement("button");
    restoreButton.textContent = "↩️ Restaurer";
    restoreButton.className = "main-button restore-button";

    restoreButton.addEventListener("click", async () => {
      if (!confirm("Veux-tu restaurer cette commande ?")) return;

      const { error } = await supabaseClient
        .from("orders")
        .update({ archived: false, archived_at: null })
        .eq("id", order.id)
        .eq("archived", true);

      if (error) {
        alert("Erreur : " + error.message);
        return;
      }

      alert("Commande restaurée !");
      await loadAdminArchivedOrders();
      await loadAdminOrders();
    });

    card.appendChild(restoreButton);

    // BOUTON SUPPRIMER
    const deleteButton = document.createElement("button");
    deleteButton.textContent = "🗑️ Supprimer";
    deleteButton.className = "main-button delete-button";

    deleteButton.addEventListener("click", async () => {
      if (!confirm("ATTENTION ! Supprimer définitivement cette commande ?")) return;

      const { error } = await supabaseClient
        .from("orders")
        .delete()
        .eq("id", order.id)
        .eq("archived", true);

      if (error) {
        alert("Erreur lors de la suppression : " + error.message);
        return;
      }

      alert("Commande supprimée définitivement !");
      await loadAdminArchivedOrders();
      await loadAdminOrders();
    });

    card.appendChild(deleteButton);

    container.appendChild(card);
  });
}
// GESTION DU CHOIX DU MOYEN DE PAIEMENT
document.addEventListener("change", function(event) {
  if (event.target.matches('input[name="paymentChoice"]')) {
    document.getElementById("paymentMethod").value = event.target.value;
  }
});