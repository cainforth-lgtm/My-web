/* =====================================================
   MY WEB — VERSION 3
   SUPABASE CLOUD VAULT
===================================================== */


/* =====================================================
   SUPABASE CONFIGURATION
===================================================== */

const SUPABASE_URL =
    "https://eeoawucsyuphrndzirod.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_jyHBawFVH48LWlTdGrfJ7Q_vNHIXD08";

const BUCKET = "files";


/* =====================================================
   GLOBAL STATE
===================================================== */

let supabaseClient = null;

let currentUser = null;

let allFiles = [];

let allNotes = [];

let currentFilter = "all";

let signupMode = false;


/* =====================================================
   START AFTER HTML LOADS
===================================================== */

document.addEventListener("DOMContentLoaded", () => {

    try {

        if (!window.supabase) {
            console.error("Supabase library was not loaded.");
            showToast("Supabase could not be loaded.");
            return;
        }

        supabaseClient =
            window.supabase.createClient(
                SUPABASE_URL,
                SUPABASE_KEY
            );

        initialize();

    } catch (error) {

        console.error(error);

        showToast(
            "Could not connect to the cloud service."
        );

    }

});


/* =====================================================
   INITIALIZE
===================================================== */

async function initialize() {

    const authForm =
        document.getElementById("authForm");

    if (!authForm) {
        console.error("authForm was not found.");
        return;
    }


    setupAuth();

    setupNavigation();

    setupUpload();

    setupModals();

    setupFilters();

    setupSearch();

    setupTheme();

    setupMobileMenu();

    setupLogout();


    const {
        data,
        error
    } = await supabaseClient
        .auth
        .getSession();


    if (error) {

        console.error(error);

        showAuth();

        return;

    }


    if (data && data.session) {

        currentUser =
            data.session.user;

        await showApp();

    } else {

        showAuth();

    }


    supabaseClient
        .auth
        .onAuthStateChange(
            async (event, session) => {

                console.log(
                    "Auth event:",
                    event
                );


                if (session) {

                    currentUser =
                        session.user;

                    await showApp();

                } else {

                    currentUser = null;

                    showAuth();

                }

            }
        );

}


/* =====================================================
   AUTHENTICATION
===================================================== */

function setupAuth() {

    const authForm =
        document.getElementById("authForm");

    const authSwitch =
        document.getElementById("authSwitch");


    authForm.addEventListener(
        "submit",
        async event => {

            event.preventDefault();


            const email =
                document
                    .getElementById("email")
                    .value
                    .trim();

            const password =
                document
                    .getElementById("password")
                    .value;


            if (!email || !password) {

                showToast(
                    "Please enter your email and password."
                );

                return;

            }


            if (password.length < 6) {

                showToast(
                    "Password must be at least 6 characters."
                );

                return;

            }


            const button =
                authForm.querySelector(
                    "button[type='submit']"
                );


            if (button) {

                button.disabled = true;

            }


            try {

                if (signupMode) {

                    await createAccount(
                        email,
                        password
                    );

                } else {

                    await signIn(
                        email,
                        password
                    );

                }

            } catch (error) {

                console.error(error);

                showToast(
                    error.message ||
                    "Something went wrong."
                );

            } finally {

                if (button) {

                    button.disabled = false;

                }

            }

        }
    );


    authSwitch.addEventListener(
        "click",
        () => {

            signupMode =
                !signupMode;

            updateAuthScreen();

        }
    );

}


/* CREATE ACCOUNT */

async function createAccount(email, password) {

    const {
        data,
        error
    } = await supabaseClient
        .auth
        .signUp({
            email: email,
            password: password
        });

    if (error) {

        console.error("SIGNUP ERROR:", error);

        showToast(error.message);

        return;
    }

    console.log("SIGNUP RESULT:", data);

    /*
       If Supabase requires email confirmation,
       show the dedicated confirmation screen.
    */

    if (data && data.user && !data.session) {

        showEmailConfirmationScreen(email);

        return;
    }

    /*
       If email confirmation is disabled,
       the user will already have a session.
    */

    if (data && data.user && data.session) {

        currentUser = data.user;

        showToast(
            "Account created successfully!"
        );

        await showApp();

        return;
    }

    showToast(
        "Account created. Please check your email."
    );
}

function showEmailConfirmationScreen(email) {

    const authScreen =
        document.getElementById("authScreen");

    if (!authScreen) return;

    authScreen.innerHTML = `

        <div class="auth-decoration"></div>

        <div class="auth-card">

            <div class="logo">

                <div class="logo-mark">
                    M
                </div>

                <div>
                    <strong>
                        My Web
                    </strong>

                    <small>
                        Cloud Vault
                    </small>
                </div>

            </div>


            <div class="email-confirmation">

                <div class="confirmation-icon">
                    ✉
                </div>


                <div class="auth-heading">

                    <span>
                        ALMOST THERE
                    </span>

                    <h1>
                        Check your email.
                    </h1>

                    <p>
                        We've sent a confirmation link to:
                    </p>

                    <strong class="confirmation-email">
                        ${escapeHTML(email)}
                    </strong>

                    <p>
                        Open the email and tap the
                        confirmation link to activate
                        your Cloud Vault account.
                    </p>

                </div>


                <button
                    class="primary-btn full"
                    id="confirmedEmailBtn"
                >
                    I've confirmed my email
                </button>


                <button
                    class="auth-switch"
                    id="backToSignInBtn"
                >
                    ← Back to Sign In
                </button>


                <p class="auth-note">
                    Didn't receive the email?
                    Check your spam or junk folder.
                </p>

            </div>

        </div>

    `;


    document
        .getElementById(
            "confirmedEmailBtn"
        )
        .addEventListener(
            "click",
            () => {

                restoreSignInScreen();

            }
        );


    document
        .getElementById(
            "backToSignInBtn"
        )
        .addEventListener(
            "click",
            () => {

                restoreSignInScreen();

            }
        );

}

function restoreSignInScreen() {

    const authScreen =
        document.getElementById("authScreen");

    if (!authScreen) return;


    authScreen.innerHTML = `

        <div class="auth-decoration"></div>

        <div class="auth-card">

            <div class="logo">

                <div class="logo-mark">
                    M
                </div>

                <div>
                    <strong>
                        My Web
                    </strong>

                    <small>
                        Cloud Vault
                    </small>
                </div>

            </div>


            <div class="auth-heading">

                <span>
                    YOUR PRIVATE SPACE
                </span>

                <h1>
                    Welcome back.
                </h1>

                <p>
                    Sign in to access your files from anywhere.
                </p>

            </div>


            <form id="authForm">

                <label>
                    Email
                </label>

                <input
                    type="email"
                    id="email"
                    placeholder="you@example.com"
                    required
                >


                <label>
                    Password
                </label>

                <input
                    type="password"
                    id="password"
                    placeholder="••••••••"
                    minlength="6"
                    required
                >


                <button
                    class="primary-btn full"
                    type="submit"
                >

                    <span id="authButtonText">
                        Sign In
                    </span>

                </button>

            </form>


            <button
                class="auth-switch"
                id="authSwitch"
            >
                Don't have an account?
                <b>Create one</b>
            </button>


            <p class="auth-note">
                Your files are stored securely in the cloud.
            </p>

        </div>

    `;


    signupMode = false;


    /*
       Reconnect the authentication
       event listeners because we rebuilt
       the form.
    */

    setupAuth();

}

/* SIGN IN */

async function signIn(
    email,
    password
) {

    const {
        data,
        error
    } =
        await supabaseClient
            .auth
            .signInWithPassword({

                email: email,

                password: password

            });


    if (error) {

        console.error(
            "LOGIN ERROR:",
            error
        );

        showToast(
            error.message
        );

        return;

    }


    currentUser =
        data.user;


    showToast(
        "Welcome back!"
    );


    await showApp();

}


/* UPDATE AUTH SCREEN */

function updateAuthScreen() {

    const title =
        document.getElementById(
            "authTitle"
        );

    const subtitle =
        document.getElementById(
            "authSubtitle"
        );

    const buttonText =
        document.getElementById(
            "authButtonText"
        );

    const switchButton =
        document.getElementById(
            "authSwitch"
        );


    if (signupMode) {

        title.textContent =
            "Create your vault.";

        subtitle.textContent =
            "Create an account and access your files anywhere.";

        buttonText.textContent =
            "Create Account";

        switchButton.innerHTML =
            "Already have an account? <b>Sign In</b>";

    } else {

        title.textContent =
            "Welcome back.";

        subtitle.textContent =
            "Sign in to access your files from anywhere.";

        buttonText.textContent =
            "Sign In";

        switchButton.innerHTML =
            "Don't have an account? <b>Create one</b>";

    }

}


/* =====================================================
   SHOW / HIDE
===================================================== */

function showAuth() {

    const authScreen =
        document.getElementById(
            "authScreen"
        );

    const app =
        document.getElementById(
            "app"
        );


    if (authScreen) {

        authScreen.classList.remove(
            "hidden"
        );

    }


    if (app) {

        app.classList.add(
            "hidden"
        );

    }

}


async function showApp() {

    const authScreen =
        document.getElementById(
            "authScreen"
        );

    const app =
        document.getElementById(
            "app"
        );


    if (authScreen) {

        authScreen.classList.add(
            "hidden"
        );

    }


    if (app) {

        app.classList.remove(
            "hidden"
        );

    }


    if (!currentUser) {

        const {
            data
        } =
            await supabaseClient
                .auth
                .getUser();

        currentUser =
            data.user;

    }


    if (!currentUser) {

        showAuth();

        return;

    }


    updateUserDisplay();

    await loadFiles();

    await loadNotes();

}


/* =====================================================
   USER DISPLAY
===================================================== */

function updateUserDisplay() {

    if (!currentUser) return;


    const email =
        currentUser.email ||
        "User";


    const emailElement =
        document.getElementById(
            "userEmail"
        );


    const avatar =
        document.getElementById(
            "avatar"
        );


    if (emailElement) {

        emailElement.textContent =
            email;

    }


    if (avatar) {

        avatar.textContent =
            email
                .charAt(0)
                .toUpperCase();

    }

}


/* =====================================================
   LOGOUT
===================================================== */

function setupLogout() {

    const logoutBtn =
        document.getElementById(
            "logoutBtn"
        );


    if (!logoutBtn) return;


    logoutBtn.addEventListener(
        "click",
        async () => {

            const {
                error
            } =
                await supabaseClient
                    .auth
                    .signOut();


            if (error) {

                showToast(
                    error.message
                );

                return;

            }


            currentUser = null;

            showToast(
                "Signed out."
            );

        }
    );

}


/* =====================================================
   NAVIGATION
===================================================== */

function setupNavigation() {

    document
        .querySelectorAll(".nav-btn")
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    openPage(
                        button.dataset.page
                    );

                    closeMobileMenu();

                }
            );

        });


    document
        .querySelectorAll(
            "[data-page]"
        )
        .forEach(button => {

            if (
                button.classList.contains(
                    "nav-btn"
                )
            ) return;


            button.addEventListener(
                "click",
                () => {

                    openPage(
                        button.dataset.page
                    );

                }
            );

        });

}


function openPage(page) {

    document
        .querySelectorAll(".page")
        .forEach(section => {

            section.classList.remove(
                "active"
            );

        });


    const target =
        document.getElementById(
            page + "Page"
        );


    if (target) {

        target.classList.add(
            "active"
        );

    }


    document
        .querySelectorAll(".nav-btn")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });


    const names = {

        dashboard:
            "Dashboard",

        files:
            "My Files",

        notes:
            "Notes",

        favorites:
            "Favorites"

    };


    const pageTitle =
        document.getElementById(
            "pageTitle"
        );


    if (pageTitle) {

        pageTitle.textContent =
            names[page] ||
            "Dashboard";

    }


    if (
        page === "favorites"
    ) {

        renderFavorites();

    }


    if (
        page === "notes"
    ) {

        renderNotes();

    }

}


/* =====================================================
   MOBILE MENU
===================================================== */

function setupMobileMenu() {

    const menuBtn =
        document.getElementById(
            "menuBtn"
        );


    if (!menuBtn) return;


    menuBtn.addEventListener(
        "click",
        () => {

            const sidebar =
                document.getElementById(
                    "sidebar"
                );

            if (sidebar) {

                sidebar.classList.toggle(
                    "open"
                );

            }

        }
    );

}


function closeMobileMenu() {

    const sidebar =
        document.getElementById(
            "sidebar"
        );


    if (sidebar) {

        sidebar.classList.remove(
            "open"
        );

    }

}


/* =====================================================
   FILE UPLOAD
===================================================== */

function setupUpload() {

    const fileInput =
        document.getElementById(
            "fileInput"
        );

    const chooseFiles =
        document.getElementById(
            "chooseFiles"
        );

    const dashboardUpload =
        document.getElementById(
            "dashboardUpload"
        );

    const filesUpload =
        document.getElementById(
            "filesUpload"
        );


    if (!fileInput) return;


    if (chooseFiles) {

        chooseFiles.addEventListener(
            "click",
            () => fileInput.click()
        );

    }


    if (dashboardUpload) {

        dashboardUpload.addEventListener(
            "click",
            () => fileInput.click()
        );

    }


    if (filesUpload) {

        filesUpload.addEventListener(
            "click",
            () => fileInput.click()
        );

    }


    fileInput.addEventListener(
        "change",
        event => {

            uploadFiles(
                event.target.files
            );

            event.target.value = "";

        }
    );


    const dropZone =
        document.getElementById(
            "dropZone"
        );


    if (!dropZone) return;


    dropZone.addEventListener(
        "dragover",
        event => {

            event.preventDefault();

            dropZone.classList.add(
                "dragging"
            );

        }
    );


    dropZone.addEventListener(
        "dragleave",
        () => {

            dropZone.classList.remove(
                "dragging"
            );

        }
    );


    dropZone.addEventListener(
        "drop",
        event => {

            event.preventDefault();

            dropZone.classList.remove(
                "dragging"
            );

            uploadFiles(
                event.dataTransfer.files
            );

        }
    );

}


/* UPLOAD FILES */

async function uploadFiles(
    fileList
) {

    if (!currentUser) {

        showToast(
            "Please sign in first."
        );

        return;

    }


    if (
        !fileList ||
        !fileList.length
    ) return;


    for (
        const file of fileList
    ) {

        try {

            showToast(
                "Uploading " +
                file.name +
                "..."
            );


            const category =
                getCategory(
                    file.type,
                    file.name
                );


            const safeName =
                sanitizeFileName(
                    file.name
                );


            const path =
                `${currentUser.id}/${category}/${Date.now()}-${safeName}`;


            const {
                error:
                    uploadError
            } =
                await supabaseClient
                    .storage
                    .from(BUCKET)
                    .upload(
                        path,
                        file,
                        {
                            cacheControl:
                                "3600",

                            upsert:
                                false
                        }
                    );


            if (uploadError) {

                console.error(
                    uploadError
                );

                showToast(
                    "Upload failed: " +
                    uploadError.message
                );

                continue;

            }


            const {
                error:
                    databaseError
            } =
                await supabaseClient
                    .from("files")
                    .insert({

                        user_id:
                            currentUser.id,

                        name:
                            file.name,

                        path:
                            path,

                        mime_type:
                            file.type,

                        size:
                            file.size,

                        category:
                            category,

                        favorite:
                            false

                    });


            if (databaseError) {

                console.error(
                    databaseError
                );

                await supabaseClient
                    .storage
                    .from(BUCKET)
                    .remove([
                        path
                    ]);

                showToast(
                    "Could not save file information."
                );

                continue;

            }

        } catch (error) {

            console.error(error);

            showToast(
                "Something went wrong."
            );

        }

    }


    await loadFiles();

    showToast(
        "Upload complete."
    );

}


/* =====================================================
   FILE DATABASE
===================================================== */

async function loadFiles() {

    if (!currentUser) return;


    const {
        data,
        error
    } =
        await supabaseClient
            .from("files")
            .select("*")
            .eq(
                "user_id",
                currentUser.id
            )
            .order(
                "created_at",
                {
                    ascending:
                        false
                }
            );


    if (error) {

        console.error(
            "LOAD FILES ERROR:",
            error
        );

        allFiles = [];

        showToast(
            "Could not load files."
        );

        return;

    }


    allFiles =
        data || [];


    renderFiles();

    updateStats();

}


/* =====================================================
   FILE RENDERING
===================================================== */

function renderFiles() {

    const searchInput =
        document.getElementById(
            "search"
        );


    const search =
        searchInput
            ? searchInput.value
                .toLowerCase()
                .trim()
            : "";


    const filtered =
        allFiles.filter(
            file => {

                const category =
                    getCategory(
                        file.mime_type,
                        file.name
                    );


                const filterMatch =
                    currentFilter === "all" ||
                    category === currentFilter;
               const searchMatch =
                    file.name
                        .toLowerCase()
                        .includes(
                            search
                        );


                return (
                    filterMatch &&
                    searchMatch
                );

            }
        );


    const all =
        document.getElementById(
            "allFiles"
        );


    const recent =
        document.getElementById(
            "recentFiles"
        );


    if (all) {

        if (!filtered.length) {

            all.innerHTML =
                emptyState(
                    "▣",
                    "No files found",
                    "Upload something to your cloud vault."
                );

        } else {

            all.innerHTML =
                filtered
                    .map(fileCard)
                    .join("");

        }
       loadImagePreviews();

    }


    if (recent) {

        const recentFiles =
            allFiles.slice(0, 6);


        if (!recentFiles.length) {

            recent.innerHTML =
                emptyState(
                    "◌",
                    "Your library is empty",
                    "Upload your first file."
                );

        } else {

            recent.innerHTML =
                recentFiles
                    .map(fileCard)
                    .join("");

        }

    }

}
async function loadImagePreviews() {

    const images =
        document.querySelectorAll(
            ".file-image-preview"
        );

    for (const img of images) {

        const fileId =
            img.dataset.previewId;

        const file =
            allFiles.find(
                item => item.id === fileId
            );

        if (!file) continue;

        const {
            data,
            error
        } =
            await supabaseClient
                .storage
                .from(BUCKET)
                .createSignedUrl(
                    file.path,
                    3600
                );

        if (error) {

            console.error(
                "Image preview error:",
                error
            );

            continue;

        }

        img.src =
            data.signedUrl;

    }

}


/* =====================================================
   FILE CARD
===================================================== */

function fileCard(file) {

    const category =
        getCategory(
            file.mime_type,
            file.name
        );


    let preview = `

        <div class="file-icon">

            ${fileIcon(category)}

        </div>

    `;


    if (category === "image") {

    preview = `
        <div class="file-icon image-preview-wrapper">
            <img
                class="file-image-preview"
                data-preview-id="${file.id}"
                src=""
                alt="${escapeHTML(file.name)}"
                loading="lazy"
            >
        </div>
    `;

    }


    const favorite =
        file.favorite
            ? "active"
            : "";


    return `

        <article class="file-card">

            <div class="file-preview">

                ${preview}

                <button
                    class="favorite-btn ${favorite}"
                    onclick="toggleFavorite('${file.id}', ${!file.favorite})"
                    title="Favorite"
                >
                    ${file.favorite ? "★" : "☆"}
                </button>

            </div>


            <div class="file-info">

                <div
                    class="file-name"
                    title="${escapeHTML(file.name)}"
                >
                    ${escapeHTML(file.name)}
                </div>


                <div class="file-meta">

                    ${formatSize(file.size)}

                    ·

                    ${category.toUpperCase()}

                </div>


                <div class="file-actions">

                    <button
                        class="small-btn"
                        onclick="previewFile('${file.id}')"
                    >
                        View
                    </button>


                    <button
                        class="small-btn"
                        onclick="downloadFile('${file.id}')"
                    >
                        ↓
                    </button>


                    <button
                        class="small-btn delete"
                        onclick="deleteFile('${file.id}')"
                    >
                        ×
                    </button>

                </div>

            </div>

        </article>

    `;

}


/* =====================================================
   PREVIEW
===================================================== */

async function previewFile(id) {

    const file =
        allFiles.find(
            item =>
                item.id === id
        );


    if (!file) return;


    const {
        data,
        error
    } =
        await supabaseClient
            .storage
            .from(BUCKET)
            .createSignedUrl(
                file.path,
                3600
            );


    if (error) {

        console.error(error);

        showToast(
            "Could not open file."
        );

        return;

    }


    const url =
        data.signedUrl;


    const category =
        getCategory(
            file.mime_type,
            file.name
        );


    let content = "";


    if (
        category === "image"
    ) {

        content = `

            <img
                src="${url}"
                alt="${escapeHTML(file.name)}"
            >

        `;

    }

    else if (
        category === "video"
    ) {

        content = `

            <video
                src="${url}"
                controls
                autoplay
            ></video>

        `;

    }

    else if (
        category === "pdf"
    ) {

        content = `

            <iframe
                src="${url}"
                title="PDF Preview"
            ></iframe>

        `;

    }

    else {

        content = `

            <div class="empty">

                <div class="empty-icon">

                    ${fileIcon(category)}

                </div>

                <h3>
                    ${escapeHTML(file.name)}
                </h3>

                <p>
                    This file type cannot be previewed here.
                </p>

                <br>

                <button
                    class="primary-btn"
                    onclick="downloadFile('${file.id}')"
                >
                    Download File
                </button>

            </div>

        `;

    }


    const previewContent =
        document.getElementById(
            "previewContent"
        );


    const previewModal =
        document.getElementById(
            "previewModal"
        );


    if (previewContent) {

        previewContent.innerHTML =
            content;

    }


    if (previewModal) {

        previewModal.classList.add(
            "show"
        );

    }

}
/* =====================================================
   DOWNLOAD
===================================================== */

async function downloadFile(id) {

    const file =
        allFiles.find(
            item =>
                item.id === id
        );


    if (!file) return;


    const {
        data,
        error
    } =
        await supabaseClient
            .storage
            .from(BUCKET)
            .download(
                file.path
            );


    if (error) {

        console.error(error);

        showToast(
            "Download failed."
        );

        return;

    }


    const url =
        URL.createObjectURL(
            data
        );


    const link =
        document.createElement(
            "a"
        );


    link.href =
        url;

    link.download =
        file.name;


    document.body.appendChild(
        link
    );

    link.click();

    link.remove();


    URL.revokeObjectURL(
        url
    );

}


/* =====================================================
   DELETE
===================================================== */

async function deleteFile(id) {

    const file =
        allFiles.find(
            item =>
                item.id === id
        );


    if (!file) return;


    if (
        !confirm(
            `Delete "${file.name}"?`
        )
    ) return;


    const {
        error:
            storageError
    } =
        await supabaseClient
            .storage
            .from(BUCKET)
            .remove([
                file.path
            ]);


    if (storageError) {

        console.error(
            storageError
        );

        showToast(
            "Failed to delete file."
        );

        return;

    }


    const {
        error:
            dbError
    } =
        await supabaseClient
            .from("files")
            .delete()
            .eq(
                "id",
                id
            );


    if (dbError) {

        console.error(
            dbError
        );

        showToast(
            "Failed to delete database record."
        );

        return;

    }


    showToast(
        "File deleted successfully."
    );


    await loadFiles();

}


/* =====================================================
   FAVORITES
===================================================== */

async function toggleFavorite(
    id,
    value
) {

    const {
        error
    } =
        await supabaseClient
            .from("files")
            .update({
                favorite:
                    value
            })
            .eq(
                "id",
                id
            )
            .eq(
                "user_id",
                currentUser.id
            );


    if (error) {

        console.error(error);

        showToast(
            "Could not update favorite."
        );

        return;

    }


    const file =
        allFiles.find(
            item =>
                item.id === id
        );


    if (file) {

        file.favorite =
            value;

    }


    renderFiles();

    renderFavorites();

}


/* RENDER FAVORITES */

function renderFavorites() {

    const container =
        document.getElementById(
            "favoriteFiles"
        );


    if (!container) return;


    const favorites =
        allFiles.filter(
            file =>
                file.favorite
        );


    if (!favorites.length) {

        container.innerHTML =
            emptyState(
                "☆",
                "No favorites yet",
                "Mark important files with the star button."
            );

        return;

    }


    container.innerHTML =
        favorites
            .map(fileCard)
            .join("");

}


/* =====================================================
   FILTERS
===================================================== */

function setupFilters() {

    document
        .querySelectorAll(
            ".filter"
        )
        .forEach(button => {

            button.addEventListener(
                "click",
                () => {

                    currentFilter =
                        button.dataset.filter;


                    document
                        .querySelectorAll(
                            ".filter"
                        )
                        .forEach(
                            item => {

                                item.classList.remove(
                                    "active"
                                );

                            }
                        );


                    button.classList.add(
                        "active"
                    );


                    renderFiles();

                }
            );

        });

}


/* =====================================================
   SEARCH
===================================================== */

function setupSearch() {

    const search =
        document.getElementById(
            "search"
        );


    if (!search) return;


    search.addEventListener(
        "input",
        () => {

            renderFiles();

        }
    );

}

/* =====================================================
   NOTES
===================================================== */

async function loadNotes() {

    if (!currentUser) return;


    const {
        data,
        error
    } =
        await supabaseClient
            .from("notes")
            .select("*")
            .eq(
                "user_id",
                currentUser.id
            )
            .order(
                "created_at",
                {
                    ascending:
                        false
                }
            );


    if (error) {

        console.error(
            "NOTES ERROR:",
            error
        );

        allNotes = [];

        /*
           The rest of the application still works
           if the notes table has not been created.
        */

        renderNotes();

        return;

    }


    allNotes =
        data || [];


    renderNotes();

}


/* RENDER NOTES */

function renderNotes() {

    const container =
        document.getElementById(
            "notesGrid"
        );


    if (!container) return;


    if (!allNotes.length) {

        container.innerHTML =
            emptyState(
                "✎",
                "No notes yet",
                "Create your first note."
            );

        return;

    }


    container.innerHTML =
        allNotes
            .map(note => `

                <article class="note-card">

                    <h3>
                        ${escapeHTML(
                            note.title ||
                            "Untitled Note"
                        )}
                    </h3>

                    <p>
                        ${escapeHTML(
                            note.content ||
                            ""
                        )}
                    </p>

                    <small>
                        ${formatDate(
                            note.created_at
                        )}
                    </small>

                    <button
                        class="small-btn delete"
                        onclick="deleteNote('${note.id}')"
                    >
                        Delete
                    </button>

                </article>

            `)
            .join("");

}


/* NEW NOTE */

function setupModals() {

    const newNote =
        document.getElementById(
            "newNote"
        );

    const closeNote =
        document.getElementById(
            "closeNote"
        );

    const cancelNote =
        document.getElementById(
            "cancelNote"
        );

    const saveNote =
        document.getElementById(
            "saveNote"
        );

    const closePreview =
        document.getElementById(
            "closePreview"
        );


    if (newNote) {

        newNote.addEventListener(
            "click",
            () => {

                openNoteModal();

            }
        );

    }


    if (closeNote) {

        closeNote.addEventListener(
            "click",
            closeNoteModal
        );

    }


    if (cancelNote) {

        cancelNote.addEventListener(
            "click",
            closeNoteModal
        );

    }


    if (saveNote) {

        saveNote.addEventListener(
            "click",
            saveNewNote
        );

    }


    if (closePreview) {

        closePreview.addEventListener(
            "click",
            closePreviewModal
        );

    }


    document
        .querySelectorAll(
            ".modal"
        )
        .forEach(modal => {

            modal.addEventListener(
                "click",
                event => {

                    if (
                        event.target === modal
                    ) {

                        modal.classList.remove(
                            "show"
                        );

                    }

                }
            );

        });

}


function openNoteModal() {

    const modal =
        document.getElementById(
            "noteModal"
        );


    if (modal) {

        modal.classList.add(
            "show"
        );

    }

}


function closeNoteModal() {

    const modal =
        document.getElementById(
            "noteModal"
        );


    if (modal) {

        modal.classList.remove(
            "show"
        );

    }

}


function closePreviewModal() {

    const modal =
        document.getElementById(
            "previewModal"
        );


    if (modal) {

        modal.classList.remove(
            "show"
        );

    }

}


/* SAVE NOTE */

async function saveNewNote() {

    if (!currentUser) {

        showToast(
            "Please sign in first."
        );

        return;

    }


    const title =
        document.getElementById(
            "noteTitle"
        ).value.trim();


    const content =
        document.getElementById(
            "noteContent"
        ).value.trim();


    if (!title && !content) {

        showToast(
            "Please write something first."
        );

        return;

    }


    const {
        error
    } =
        await supabaseClient
            .from("notes")
            .insert({

                user_id:
                    currentUser.id,

                title:
                    title ||
                    "Untitled Note",

                content:
                    content

            });


    if (error) {

        console.error(error);

        showToast(
            "Could not save note."
        );

        return;

    }


    document.getElementById(
        "noteTitle"
    ).value = "";


    document.getElementById(
        "noteContent"
    ).value = "";


    closeNoteModal();

    await loadNotes();

    showToast(
        "Note saved."
    );

}


/* DELETE NOTE */

async function deleteNote(id) {

    if (
        !confirm(
            "Delete this note?"
        )
    ) return;


    const {
        error
    } =
        await supabaseClient
            .from("notes")
            .delete()
            .eq(
                "id",
                id
            )
            .eq(
                "user_id",
                currentUser.id
            );


    if (error) {

        console.error(error);

        showToast(
            "Could not delete note."
        );

        return;

    }


    await loadNotes();

    showToast(
        "Note deleted."
    );

}
/* =====================================================
   STATISTICS
===================================================== */

function updateStats() {

    const total =
        allFiles.length;


    const photos =
        allFiles.filter(
            file =>
                getCategory(
                    file.mime_type,
                    file.name
                ) === "image"
        ).length;


    const videos =
        allFiles.filter(
            file =>
                getCategory(
                    file.mime_type,
                    file.name
                ) === "video"
        ).length;


    const documents =
        allFiles.filter(
            file => {

                const category =
                    getCategory(
                        file.mime_type,
                        file.name
                    );

                return (
                    category ===
                        "pdf" ||
                    category ===
                        "document"
                );

            }
        ).length;


    setText(
        "totalFiles",
        total
    );

    setText(
        "photoCount",
        photos
    );

    setText(
        "videoCount",
        videos
    );

    setText(
        "documentCount",
        documents
    );

}


/* =====================================================
   THEME
===================================================== */

function setupTheme() {

    const themeBtn =
        document.getElementById(
            "themeBtn"
        );


    if (!themeBtn) return;


    const savedTheme =
        localStorage.getItem(
            "myweb-theme"
        );


    if (
        savedTheme === "dark"
    ) {

        document.body.classList.add(
            "dark"
        );

    }


    themeBtn.addEventListener(
        "click",
        () => {

            document.body.classList.toggle(
                "dark"
            );


            const dark =
                document.body.classList.contains(
                    "dark"
                );


            localStorage.setItem(
                "myweb-theme",
                dark
                    ? "dark"
                    : "light"
            );

        }
    );

}


/* =====================================================
   HELPERS
===================================================== */

function getCategory(
    mime,
    name
) {

    mime =
        mime ||
        "";


    name =
        name ||
        "";


    const extension =
        name
            .split(".")
            .pop()
            .toLowerCase();


    if (
        mime.startsWith(
            "image/"
        )
    ) {

        return "image";

    }


    if (
        mime.startsWith(
            "video/"
        )
    ) {

        return "video";

    }


    if (
        mime ===
            "application/pdf" ||
        extension === "pdf"
    ) {

        return "pdf";

    }


    const documentExtensions = [

        "doc",
        "docx",
        "txt",
        "rtf",
        "odt",
        "xls",
        "xlsx",
        "csv",
        "ppt",
        "pptx"

    ];


    if (
        documentExtensions.includes(
            extension
        )
    ) {

        return "document";

    }


    if (
        mime.startsWith(
            "text/"
        )
    ) {

        return "document";

    }


    return "other";

}


/* FILE ICON */

function fileIcon(
    category
) {

    const icons = {

        image:
            "▧",

        video:
            "▶",

        pdf:
            "PDF",

        document:
            "DOC",

        other:
            "FILE"

    };


    return (
        icons[category] ||
        "FILE"
    );

}


/* SANITIZE */

function sanitizeFileName(
    name
) {

    return name
        .replace(
            /[^a-zA-Z0-9._-]/g,
            "_"
        );

}


/* ESCAPE HTML */

function escapeHTML(
    text
) {

    return String(text || "")
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}
/* FORMAT SIZE */

function formatSize(
    bytes
) {

    if (
        bytes === 0
    ) return "0 Bytes";


    if (!bytes) return "Unknown";


    const units = [

        "Bytes",
        "KB",
        "MB",
        "GB",
        "TB"

    ];


    const index =
        Math.floor(
            Math.log(bytes) /
            Math.log(1024)
        );


    return (
        parseFloat(
            (
                bytes /
                Math.pow(
                    1024,
                    index
                )
            ).toFixed(2)
        ) +
        " " +
        units[index]
    );

}


/* FORMAT DATE */

function formatDate(
    date
) {

    if (!date) return "";


    return new Date(
        date
    ).toLocaleDateString(
        undefined,
        {
            year:
                "numeric",

            month:
                "short",

            day:
                "numeric"
        }
    );

}


/* SET TEXT */

function setText(
    id,
    value
) {

    const element =
        document.getElementById(
            id
        );


    if (element) {

        element.textContent =
            value;

    }

}


/* EMPTY STATE */

function emptyState(
    icon,
    title,
    message
) {

    return `

        <div class="empty">

            <div class="empty-icon">
                ${icon}
            </div>

            <h3>
                ${escapeHTML(title)}
            </h3>

            <p>
                ${escapeHTML(message)}
            </p>

        </div>

    `;

}


/* =====================================================
   TOAST
===================================================== */

let toastTimer = null;


function showToast(
    message
) {

    const toast =
        document.getElementById(
            "toast"
        );


    const toastText =
        document.getElementById(
            "toastText"
        );


    if (!toast || !toastText) {

        console.log(
            "TOAST:",
            message
        );

        return;

    }


    toastText.textContent =
        message;


    toast.classList.add(
        "show"
    );


    clearTimeout(
        toastTimer
    );


    toastTimer =
        setTimeout(
            () => {

                toast.classList.remove(
                    "show"
                );

            },
            3500
        );

}


/* =====================================================
   END
===================================================== */
            
