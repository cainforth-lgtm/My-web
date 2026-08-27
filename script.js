/* =====================================================
   MY WEB - PERSONAL FILE VAULT
   ===================================================== */


/* DATABASE */
const SUPABASE_URL = "PASTE_YOUR_PROJECT_URL_HERE";
const SUPABASE_KEY = "PASTE_YOUR_PUBLISHABLE_KEY_HERE";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);
let db;

const request = indexedDB.open("MyWebVault", 1);

request.onupgradeneeded = function(event) {

    db = event.target.result;

    if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files", {
            keyPath: "id",
            autoIncrement: true
        });
    }

    if (!db.objectStoreNames.contains("notes")) {
        db.createObjectStore("notes", {
            keyPath: "id",
            autoIncrement: true
        });
    }
};

request.onsuccess = function(event) {

    db = event.target.result;

    renderFiles();
    renderNotes();
    updateStats();
};

request.onerror = function() {
    showToast("Storage could not be opened.");
};


/* NAVIGATION */

const navItems = document.querySelectorAll(".nav-item");
const sections = document.querySelectorAll(".section");
const pageLabel = document.getElementById("pageLabel");

navItems.forEach(item => {

    item.addEventListener("click", () => {

        const sectionName = item.dataset.section;

        showSection(sectionName);

    });

});


function showSection(name) {

    sections.forEach(section => {
        section.classList.remove("active-section");
    });

    navItems.forEach(item => {
        item.classList.remove("active");
    });

    document.getElementById(name).classList.add("active-section");

    const selected = document.querySelector(
        `[data-section="${name}"]`
    );

    if (selected) {
        selected.classList.add("active");
    }

    pageLabel.textContent =
        name.charAt(0).toUpperCase() + name.slice(1);

}


/* MOBILE MENU */

document.getElementById("mobileMenu")
    .addEventListener("click", () => {

        document.querySelector(".sidebar")
            .classList.toggle("open");

    });


/* FILE UPLOAD */

const fileInput = document.getElementById("fileInput");
const chooseFiles = document.getElementById("chooseFiles");
const heroUpload = document.getElementById("heroUpload");
const filesUpload = document.getElementById("filesUpload");

chooseFiles.onclick = () => fileInput.click();
heroUpload.onclick = () => fileInput.click();
filesUpload.onclick = () => fileInput.click();


fileInput.addEventListener("change", () => {

    uploadFiles(fileInput.files);

    fileInput.value = "";

});


/* DRAG & DROP */

const dropZone = document.getElementById("dropZone");

dropZone.addEventListener("dragover", event => {

    event.preventDefault();

    dropZone.classList.add("dragging");

});


dropZone.addEventListener("dragleave", () => {

    dropZone.classList.remove("dragging");

});


dropZone.addEventListener("drop", event => {

    event.preventDefault();

    dropZone.classList.remove("dragging");

    uploadFiles(event.dataTransfer.files);

});


/* SAVE FILES */

function uploadFiles(files) {

    if (!files || files.length === 0) return;

    const transaction =
        db.transaction(["files"], "readwrite");

    const store =
        transaction.objectStore("files");

    Array.from(files).forEach(file => {

        const fileData = {

            name: file.name,

            type: file.type,

            size: file.size,

            date: new Date().toISOString(),

            blob: file

        };

        store.add(fileData);

    });

    transaction.oncomplete = () => {

        showToast(
            `${files.length} file${files.length > 1 ? "s" : ""} uploaded`
        );

        renderFiles();
        updateStats();

    };

}


/* FILE CATEGORY */

function getCategory(type, name = "") {

    const extension =
        name.split(".").pop().toLowerCase();

    if (type.startsWith("image/")) return "image";

    if (type.startsWith("video/")) return "video";

    if (
        type === "application/pdf" ||
        extension === "pdf"
    ) {
        return "pdf";
    }

    if (
        type.includes("word") ||
        type.includes("document") ||
        ["doc", "docx", "txt", "rtf"].includes(extension)
    ) {
        return "document";
    }

    return "other";
}


/* FILE ICON */

function getFileIcon(category) {

    const icons = {

        image: "▧",

        video: "▶",

        pdf: "PDF",

        document: "DOC",

        other: "FILE"

    };

    return icons[category] || "FILE";
}


/* FORMAT SIZE */

function formatSize(bytes) {

    if (bytes === 0) return "0 B";

    const units = [
        "B",
        "KB",
        "MB",
        "GB"
    ];

    const i =
        Math.floor(Math.log(bytes) / Math.log(1024));

    return (
        (bytes / Math.pow(1024, i)).toFixed(1)
        + " "
        + units[i]
    );

}


/* GET FILES */

function getFiles(callback) {

    const transaction =
        db.transaction(["files"], "readonly");

    const store =
        transaction.objectStore("files");

    const request =
        store.getAll();

    request.onsuccess = () => {

        callback(request.result.reverse());

    };

}


/* RENDER FILES */

let currentFilter = "all";

function renderFiles() {

    if (!db) return;

    getFiles(files => {

        const recent =
            document.getElementById("recentFiles");

        const all =
            document.getElementById("allFiles");

        const search =
            document.getElementById("searchInput")
                .value
                .toLowerCase();

        const filtered =
            files.filter(file => {

                const category =
                    getCategory(file.type, file.name);

                const matchesFilter =
                    currentFilter === "all" ||
                    category === currentFilter;

                const matchesSearch =
                    file.name
                        .toLowerCase()
                        .includes(search);

                return matchesFilter && matchesSearch;

            });


        if (filtered.length === 0) {

            all.innerHTML = emptyFiles();

        } else {

            all.innerHTML =
                filtered.map(fileCard).join("");

        }


        const recentFiles =
            files.slice(0, 6);

        if (recentFiles.length === 0) {

            recent.innerHTML = emptyFiles();

        } else {

            recent.innerHTML =
                recentFiles.map(fileCard).join("");

        }

    });

}


/* FILE CARD */

function fileCard(file) {

    const category =
        getCategory(file.type, file.name);

    const url =
        URL.createObjectURL(file.blob);

    let preview = `
        <div class="file-type">
            ${getFileIcon(category)}
        </div>
    `;


    if (category === "image") {

        preview = `
            <img
                src="${url}"
                alt="${escapeHTML(file.name)}"
            >
        `;

    }


    if (category === "video") {

        preview = `
            <video
                src="${url}"
                muted
            ></video>
        `;

    }


    return `

        <article class="file-card">

            <div class="file-preview">
                ${preview}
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
                        class="small-button"
                        onclick="previewFile(${file.id})"
                    >
                        View
                    </button>

                    <button
                        class="small-button"
                        onclick="downloadFile(${file.id})"
                    >
                        Download
                    </button>

                    <button
                        class="small-button delete"
                        onclick="deleteFile(${file.id})"
                    >
                        Delete
                    </button>

                </div>

            </div>

        </article>
    `;
}


/* EMPTY FILES */

function emptyFiles() {

    return `

        <div class="empty-state">

            <div>◌</div>

            <h3>No files found</h3>

            <p>
                Upload something to your library.
            </p>

        </div>

    `;

}


/* PREVIEW */

function previewFile(id) {

    const transaction =
        db.transaction(["files"], "readonly");

    const store =
        transaction.objectStore("files");

    const request =
        store.get(id);

    request.onsuccess = () => {

        const file = request.result;

        if (!file) return;

        const url =
            URL.createObjectURL(file.blob);

        const category =
            getCategory(file.type, file.name);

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
                    title="PDF preview"
                ></iframe>
            `;

        }

        else {

            content = `

                <div class="empty-state">

                    <div>${getFileIcon(category)}</div>

                    <h3>
                        ${escapeHTML(file.name)}
                    </h3>

                    <p>
                        Preview is not available for
                        this file type.
                    </p>

                    <br>

                    <button
                        class="primary-button"
                        onclick="downloadFile(${file.id})"
                    >
                        Download File
                    </button>

                </div>

            `;

        }

        document.getElementById("previewContent")
            .innerHTML = content;

        document.getElementById("previewModal")
            .classList.add("show");

    };

}


/* DOWNLOAD */

function downloadFile(id) {

    const transaction =
        db.transaction(["files"], "readonly");

    const store =
        transaction.objectStore("files");

    const request =
        store.get(id);

    request.onsuccess = () => {

        const file = request.result;

        const url =
            URL.createObjectURL(file.blob);

        const link =
            document.createElement("a");

        link.href = url;

        link.download = file.name;

        document.body.appendChild(link);

        link.click();

        link.remove();

        URL.revokeObjectURL(url);

    };

}


/* DELETE FILE */

function deleteFile(id) {

    if (!confirm("Delete this file?")) return;

    const transaction =
        db.transaction(["files"], "readwrite");

    transaction.objectStore("files")
        .delete(id);

    transaction.oncomplete = () => {

        showToast("File deleted");

        renderFiles();
        updateStats();

    };

}


/* FILTERS */

document.querySelectorAll(".filter")
    .forEach(button => {

        button.addEventListener("click", () => {

            document.querySelectorAll(".filter")
                .forEach(btn =>
                    btn.classList.remove("active")
                );

            button.classList.add("active");

            currentFilter =
                button.dataset.filter;

            renderFiles();

        });

    });


/* SEARCH */

document.getElementById("searchInput")
    .addEventListener("input", () => {

        renderFiles();

    });


/* NOTES */

document.getElementById("newNote")
    .addEventListener("click", openNoteModal);


document.getElementById("closeNote")
    .addEventListener("click", closeNoteModal);


document.getElementById("cancelNote")
    .addEventListener("click", closeNoteModal);


function openNoteModal() {

    document.getElementById("noteTitle").value = "";

    document.getElementById("noteContent").value = "";

    document.getElementById("noteModal")
        .classList.add("show");

}


function closeNoteModal() {

    document.getElementById("noteModal")
        .classList.remove("show");

}


/* SAVE NOTE */

document.getElementById("saveNote")
    .addEventListener("click", () => {

        const title =
            document.getElementById("noteTitle")
                .value
                .trim();

        const content =
            document.getElementById("noteContent")
                .value
                .trim();

        if (!title || !content) {

            showToast("Please enter a title and note.");

            return;

        }


        const transaction =
            db.transaction(["notes"], "readwrite");

        transaction.objectStore("notes").add({

            title,

            content,

            date: new Date().toISOString()

        });


        transaction.oncomplete = () => {

            closeNoteModal();

            renderNotes();

            updateStats();

            showToast("Note saved.");

        };

    });


/* GET NOTES */

function renderNotes() {

    if (!db) return;

    const transaction =
        db.transaction(["notes"], "readonly");

    const store =
        transaction.objectStore("notes");

    const request =
        store.getAll();

    request.onsuccess = () => {

        const notes =
            request.result.reverse();

        const container =
            document.getElementById("notesGrid");

        if (notes.length === 0) {

            container.innerHTML = `

                <div class="empty-state">

                    <div>✎</div>

                    <h3>No notes yet</h3>

                    <p>
                        Create your first note.
                    </p>

                </div>

            `;

            return;

        }


        container.innerHTML =
            notes.map(note => `

                <article class="note-card">

                    <button
                        class="note-delete"
                        onclick="deleteNote(${note.id})"
                    >
                        ×
                    </button>

                    <h3>
                        ${escapeHTML(note.title)}
                    </h3>

                    <p>
                        ${escapeHTML(note.content)}
                    </p>

                    <div class="note-date">
                        ${new Date(note.date)
                            .toLocaleDateString()}
                    </div>

                </article>

            `).join("");

    };

}


/* DELETE NOTE */

function deleteNote(id) {

    if (!confirm("Delete this note?")) return;

    const transaction =
        db.transaction(["notes"], "readwrite");

    transaction.objectStore("notes")
        .delete(id);

    transaction.oncomplete = () => {

        renderNotes();

        updateStats();

        showToast("Note deleted.");

    };

}


/* STATISTICS */

function updateStats() {

    if (!db) return;

    getFiles(files => {

        const photos =
            files.filter(f =>
                getCategory(f.type, f.name) === "image"
            ).length;

        const videos =
            files.filter(f =>
                getCategory(f.type, f.name) === "video"
            ).length;

        document.getElementById("totalFiles")
            .textContent = files.length;

        document.getElementById("photoCount")
            .textContent = photos;

        document.getElementById("videoCount")
            .textContent = videos;

        document.getElementById("storageText")
            .textContent =
            `${files.length} file${files.length !== 1 ? "s" : ""}`;

        const totalSize =
            files.reduce(
                (sum,file) => sum + file.size,
                0
            );

        const progress =
            Math.min(
                (totalSize / (500 * 1024 * 1024)) * 100,
                100
            );

        document.getElementById("storageProgress")
            .style.width = progress + "%";

    });


    const transaction =
        db.transaction(["notes"], "readonly");

    const request =
        transaction.objectStore("notes")
            .count();

    request.onsuccess = () => {

        document.getElementById("noteCount")
            .textContent = request.result;

    };

}


/* CLOSE PREVIEW */

document.getElementById("closePreview")
    .addEventListener("click", () => {

        document.getElementById("previewModal")
            .classList.remove("show");

        document.getElementById("previewContent")
            .innerHTML = "";

    });


/* VIEW ALL */

document.querySelectorAll("[data-go]")
    .forEach(button => {

        button.addEventListener("click", () => {

            showSection(button.dataset.go);

        });

    });


/* THEME BUTTON */

document.getElementById("themeButton")
    .addEventListener("click", () => {

        document.body.classList.toggle("light-mode");

        showToast(
            document.body.classList.contains("light-mode")
                ? "Light mode"
                : "Dark mode"
        );

    });


/* TOAST */

function showToast(message) {

    const toast =
        document.getElementById("toast");

    document.getElementById("toastMessage")
        .textContent = message;

    toast.classList.add("show");

    setTimeout(() => {

        toast.classList.remove("show");

    }, 2500);

}


/* SECURITY */

function escapeHTML(value) {

    return String(value)
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");

}
