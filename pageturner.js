
const defaultBooks = [
    { id: 1, title: "The Quiet Garden", author: "Maya Bennett", price: 399, category: "Fiction", cover: "cover-1" },
    { id: 2, title: "Small Wonders", author: "Oliver James", price: 299, category: "Personal Growth", cover: "cover-2" },
    { id: 3, title: "Beyond the Page", author: "Nina Kapoor", price: 449, category: "Adventure", cover: "cover-3" },
    { id: 4, title: "The Golden Hour", author: "Daniel Reed", price: 349, category: "Lifestyle", cover: "cover-4" },
    { id: 5, title: "Letters to Tomorrow", author: "A. Morgan", price: 279, category: "Poetry", cover: "cover-5" },
    { id: 6, title: "A Better Morning", author: "Riya Sen", price: 325, category: "Wellness", cover: "cover-6" }
];

// Save the catalogue separately from the shopping cart.
function readStored(key, fallback) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return Array.isArray(value) ? value : fallback;
    } catch {
        return fallback;
    }
}

function persist(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        document.getElementById("book-status").textContent =
            "Browser storage unavailable. Changes will last until this page is reloaded.";
    }
}

let books = readStored("pageTurnerBooks", defaultBooks).filter(book =>
    book && Number.isSafeInteger(book.id) && typeof book.title === "string" &&
    typeof book.author === "string" && typeof book.category === "string" &&
    Number.isFinite(book.price) && book.price >= 0
);

// Escape user-entered text before inserting it into HTML.
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
}

const bookGrid = document.getElementById("book-grid");
const searchInput = document.getElementById("book-search");
const emptyMessage = document.getElementById("empty-message");
const cartCount = document.getElementById("cart-count");

const buttonTimers = new WeakMap();
let cart = readStored("pageTurnerCart", []);

function getCart() {
    return cart.filter(item => item && books.some(book => book.id === item.id) &&
        Number.isSafeInteger(item.quantity) && item.quantity > 0)
        .map(item => ({ ...books.find(book => book.id === item.id), quantity: item.quantity }));
}

function saveCart(newCart) {
    cart = newCart;
    persist("pageTurnerCart", cart);
    updateCartCount();
}

function removeFromCart(bookId, all = false) {
    const updated = getCart();
    const item = updated.find(item => item.id === bookId);
    if (!item) return;
    item.quantity = all ? 0 : item.quantity - 1;
    saveCart(updated.filter(item => item.quantity > 0));
}

function deleteBook(bookId) {
    const book = books.find(book => book.id === bookId);
    if (!book || !window.confirm("Delete " + book.title + " from the catalogue and cart?")) return;
    books = books.filter(book => book.id !== bookId);
    persist("pageTurnerBooks", books);
    saveCart(getCart());
    renderBooks(searchInput.value);
    document.getElementById("book-status").textContent = book.title + " deleted.";
}

document.getElementById("book-form").addEventListener("submit", event => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = data.get("title").trim();
    const author = data.get("author").trim();
    const category = data.get("category").trim();
    const price = Number(data.get("price"));
    if (!title || !author || !category || !Number.isFinite(price) || price < 0 || price > 1000000) {
        document.getElementById("book-status").textContent = "Please enter valid book details.";
        return;
    }
    const id = Math.max(0, ...books.map(book => book.id)) + 1;
    books.push({ id, title, author, category, price, cover: "cover-" + ((id - 1) % 6 + 1) });
    persist("pageTurnerBooks", books);
    form.reset();
    searchInput.value = "";
    renderBooks();
    document.getElementById("book-status").textContent = title + " added to the catalogue.";
});

function updateCartCount() {
    const totalItems = getCart().reduce((total, item) => total + item.quantity, 0);
    cartCount.textContent = totalItems;
    const container = document.getElementById("cart-items");
    const cart = getCart();
    container.textContent = "";
    for (const item of cart) {
        const row = document.createElement("div");
        row.className = "cart-row";
        const label = document.createElement("span");
        label.textContent = `${item.title} × ${item.quantity} — ₹${(item.price * item.quantity).toFixed(2)}`;
        row.appendChild(label);
        const actions = document.createElement("div");
        actions.className = "cart-actions";
        for (const [caption, all] of [["− 1", false], ["Remove", true]]) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "delete-button";
            button.textContent = caption;
            button.setAttribute("aria-label", caption + " " + item.title);
            button.addEventListener("click", () => removeFromCart(item.id, all));
            actions.appendChild(button);
        }
        row.appendChild(actions);
        container.appendChild(row);
    }
    const total = document.createElement("p");
    total.textContent = cart.length ? `Total: ₹${cart.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)}` : "Your cart is empty.";
    container.appendChild(total);
}

function addToCart(bookId) {
    const selectedBook = books.find(book => book.id === bookId);
    if (!selectedBook) return;

    const cart = getCart();
    const existingItem = cart.find(item => item.id === bookId);

    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({ ...selectedBook, quantity: 1 });
    }

    saveCart(cart);
    const button = document.querySelector(`[data-book-id="${bookId}"]`);
    if (button) {
        clearTimeout(buttonTimers.get(button));
        button.textContent = "Added ✓";
        buttonTimers.set(button, window.setTimeout(() => { button.textContent = "Add to cart +"; }, 900));
    }
}

function renderBooks(searchTerm = "") {
    const term = searchTerm.trim().toLowerCase();
    const filteredBooks = books.filter(book =>
        book.title.toLowerCase().includes(term) ||
        book.author.toLowerCase().includes(term) ||
        book.category.toLowerCase().includes(term)
    );

    bookGrid.innerHTML = filteredBooks.map(book => `
        <article class="book-card">
            <div class="cover-wrap">
                <div class="cover ${/^cover-[1-6]$/.test(book.cover) ? book.cover : "cover-1"}" role="img" aria-label="Decorative cover for ${escapeHTML(book.title)}">
                    <span class="cover-title">${escapeHTML(book.title)}</span>
                    <span class="cover-author">${escapeHTML(book.author)}</span>
                </div>
            </div>
            <p class="book-category">${escapeHTML(book.category)}</p>
            <h3 class="book-title">${escapeHTML(book.title)}</h3>
            <p class="book-author">by ${escapeHTML(book.author)}</p>
            <div class="book-bottom">
                <span class="book-price">₹${book.price.toFixed(2)}</span>
                <button class="add-button" type="button" data-book-id="${book.id}" onclick="addToCart(${book.id})">Add to cart +</button>
            </div>
            <button class="delete-button delete-book" type="button" onclick="deleteBook(${book.id})">Delete book</button>
        </article>
    `).join("");

    emptyMessage.hidden = filteredBooks.length !== 0;
}

searchInput.addEventListener("input", event => renderBooks(event.target.value));
document.getElementById("year").textContent = new Date().getFullYear();

renderBooks();
updateCartCount();
