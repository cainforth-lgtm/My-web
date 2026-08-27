/* =====================================================
   MY WEB — VERSION 2
   SUPABASE CLOUD VAULT
===================================================== */


/* =====================================================
   SUPABASE CONFIGURATION
===================================================== */

const SUPABASE_URL =
    "https://eeoawucsyuphrndzirod.supabase.co/rest/v1/";

const SUPABASE_KEY =
    "sb_publishable_jyHBawFVH48LWlTdGrfJ7Q_vNHIXD08";


const supabaseClient =
    window.supabase.createClient(
        SUPABASE_URL,
        SUPABASE_KEY
    );


const BUCKET = "files";


/* =====================================================
   STATE
===================================================== */

let currentUser = null;

let allFiles = [];

let currentFilter = "all";

let signupMode = false;


/* =====================================================
   ELEMENTS
===================================================== */

const authScreen =
    document.getElementById("authScreen");

const app =
    document.getElementById("app");

const authForm =
    document.getElementById("authForm");

const authTitle =
    document.getElementById("authTitle");

const authSubtitle =
    document.getElementById("authSubtitle");

const authButtonText =
    document.getElementById("authButtonText");

const authSwitch =
    document.getElementById("authSwitch");


/* =====================================================
   START
===================================================== */

document.addEventListener(
    "DOMContentLoaded",
    initialize
);


async function initialize() {

    const {
        data
    } = await supabaseClient
        .auth
        .getSession();

    if (data.session) {

        currentUser =
            data.session.user;

        showApp();

    } else {

        showAuth();

    }


    supabaseClient
        .auth
        .onAuthStateChange(
            async (event, session) => {

                if (session) {

                    currentUser =
                        session.user;

                    showApp();

                } else {

                    currentUser = null;

                    showAuth();

                }

            }
        );

}


/* =====================================================
   AUTH
===================================================== */

authForm.addEventListener(
    "submit",
    async event => {

        event.preventDefault();

        const email =
            document.getElementById("email")
                .value
                .trim();

        const password =
            document.getElementById("password")
                .value;


        if (signupMode) {

            const {
                error
            } =
                await supabaseClient
                    .auth
                    .signUp({
                        email,
                        password
                    });


            if (error) {

                showToast(error.message);

                return;

            }


            showToast(
                "Account created. Check your email if verification is enabled."
            );

        } else {

            const {
                data,
                error
            } =
                await supabaseClient
                    .auth
                    .signInWithPassword({
                        email,
                        password
                    });


            if (error) {

                showToast(error.message);

                return;

            }


            currentUser =
                data.user;

            showApp();

        }

    }
);


/* AUTH MODE SWITCH */

authSwitch.addEventListener(
    "click",
    () => {

        signupMode =
            !signupMode;


        if (signupMode) {

            authTitle.textContent =
                "Create your vault.";

            authSubtitle.textContent =
                "Create an account and access your files anywhere.";

            authButtonText.textContent =
                "Create Account";

            authSwitch.innerHTML =
                "Already have an account? <b>Sign In</b>";

        } else {

            authTitle.textContent =
                "Welcome back.";

            authSubtitle.textContent =
                "Sign in to access your files from anywhere.";

            authButtonText.textContent =
                "Sign In";

            authSwitch.innerHTML =
                "Don't have an account? <b>Create one</b>";

        }

    }
);


/* LOGOUT */

document.getElementById("logoutBtn")
    .addEventListener(
        "click",
        async () => {

            await supabaseClient
                .auth
                .signOut();

        }
    );


/* =====================================================
   SHOW / HIDE APP
===================================================== */

function showAuth() {

    authScreen.classList.remove("hidden");

    app.classList.add("hidden");

}


async function showApp() {

    authScreen.classList.add("hidden");

    app.classList.remove("hidden");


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


    updateUserDisplay();

    await loadFiles();

    await loadNotes();

}


/* USER */

function updateUserDisplay() {

    if (!currentUser) return;

    const email =
        currentUser.email || "User";

    document.getElementById(
        "userEmail"
    ).textContent = email;

    document.getElementById(
        "avatar"
    ).textContent =
        email.charAt(0).toUpperCase();

}


/* =====================================================
   NAVIGATION
===================================================== */

document.querySelectorAll(".nav-btn")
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


document.querySelectorAll("[data-page]")
    .forEach(button => {

        if (
            button.classList.contains("nav-btn")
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


function openPage(page) {

    document.querySelectorAll(".page")
        .forEach(section => {

            section.classList.remove("active");

        });


    const target =
        document.getElementById(
            page + "Page"
        );


    if (target) {

        target.classList.add("active");

    }


    document.querySelectorAll(".nav-btn")
        .forEach(button => {

            button.classList.toggle(
                "active",
                button.dataset.page === page
            );

        });


    const names = {

        dashboard: "Dashboard",

        files: "My Files",

        notes: "Notes",

        favorites: "Favorites"

    };


    document.getElementById(
        "pageTitle"
    ).textContent =
        names[page] || "Dashboard";


    if (page === "favorites") {

        renderFavorites();

    }

}


/* MOBILE MENU */

document.getElementById("menuBtn")
    .addEventListener(
        "click",
        () => {

            document
                .getElementById("sidebar")
                .classList.toggle("open");

        }
    );


function closeMobileMenu() {

    document
        .getElementById("sidebar")
        .classList.remove("open");

}


/* =====================================================
   FILE UPLOAD
===================================================== */

const fileInput =
    document.getElementById("fileInput");

document.getElementById("chooseFiles")
    .addEventListener(
        "click",
        () => fileInput.click()
    );


document.getElementById("dashboardUpload")
    .addEventListener(
        "click",
        () => fileInput.click()
    );


document.getElementById("filesUpload")
    .addEventListener(
        "click",
        () => fileInput.click()
    );


fileInput.addEventListener(
    "change",
    event => {

        uploadFiles(
            event.target.files
        );

        event.target.value = "";

    }
);


/* DRAG & DROP */

const dropZone =
    document.getElementById("dropZone");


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


/* UPLOAD */

async function uploadFiles(fileList) {

    if (!currentUser) {

        showToast(
            "Please sign in first."
        );

        return;

    }


    if (!fileList.length) return;


    for (const file of fileList) {

        try {

            showToast(
                "Uploading " + file.name + "..."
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
                error: uploadError
            } =
                await supabaseClient
                    .storage
                    .from(BUCKET)
                    .upload(
                        path,
                        file,
                        {
                            cacheControl: "3600",
                            upsert: false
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
                error: databaseError
            } =
                await supabaseClient
                    .from("files")
                    .insert({

                        user_id:
                            currentUser.id,

                        name:
                            file.name,

                        path,

                        mime_type:
                            file.type,

                        size:
                            file.size,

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
                    .remove([path]);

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
                    ascending: false
                }
            );


    if (error) {

        console.error(error);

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

    const search =
        document.getElementById(
            "search"
        ).value
        .toLowerCase()
        .trim();


    let filtered =
        allFiles.filter(file => {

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
                    .includes(search);


            return (
                filterMatch &&
                searchMatch
            );

        });


    const all =
        document.getElementById(
            "allFiles"
        );


    const recent =
        document.getElementById(
            "recentFiles"
        );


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


    const recentFiles =
        allFiles.slice(0,6);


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


/* FILE CARD */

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


    /*
       We use a placeholder here.
       A signed URL is generated after clicking View.
    */

    if (category === "image") {

        preview = `
            <div
                class="file-icon"
                data-preview-id="${file.id}"
            >
                ▧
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
   FILE PREVIEW
===================================================== */

async function previewFile(id) {

    const file =
        allFiles.find(
            item => item.id === id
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


    if (category === "image") {

        content = `
            <img
                src="${url}"
                alt="${escapeHTML(file.name)}"
            >
        `;

    }

    else if (category === "video") {

        content = `
            <video
                src="${url}"
                controls
                autoplay
            ></video>
        `;

    }

    else if (category === "pdf") {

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


    document.getElementById(
        "previewContent"
    ).innerHTML = content;


    document.getElementById(
        "previewModal"
    ).classList.add("show");

}


/* =====================================================
   DOWNLOAD
===================================================== */

async function downloadFile(id) {

    const file =
        allFiles.find(
            item => item.id === id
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

        showToast(
            "Download failed."
        );

        return;

    }


    const url =
        URL.createObjectURL(data);


    const link =
        document.createElement("a");


    link.href = url;

    link.download = file.name;


    document.body.appendChild(link);

    link.click();

    link.remove();


    URL.revokeObjectURL(url);

}


/* =====================================================
   DELETE
===================================================== */

async function deleteFile(id) {
    const file = allFiles.find(item => item.id === id);
    if (!file) return;

    if (!confirm(`Delete "${file.name}"?`)) return;

    // 1. Delete from Supabase Storage
    const { error: storageError } = await supabaseClient
        .storage
        .from(BUCKET)
        .remove([file.path]);

    if (storageError) {
        showToast("Failed to delete file from storage.");
        console.error(storageError);
        return;
    }

    // 2. Delete from Database Table
    const { error: dbError } = await supabaseClient
        .from("files")
        .delete()
        .eq("id", id);

    if (dbError) {
        showToast("Failed to delete record from database.");
        console.error(dbError);
        return;
    }

    showToast("File deleted successfully.");
    await loadFiles();
}
