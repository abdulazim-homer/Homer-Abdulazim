// 1. نربط الكود بعناصر قسم LOGIN فقط.
const storageKey = "homerLoginUsers";
const loginForm = document.getElementById("login-form");
const loginName = document.getElementById("login-name");
const loginEmail = document.getElementById("login-email");
const loginPass = document.getElementById("login-password");
const passwordToggle = document.getElementById("login-password-toggle");
const loginBtn = document.getElementById("login-btn");
const loginSearch = document.getElementById("login-search");
const loginList = document.getElementById("login-list");
const loginRow = document.getElementById("login-row");
const loginStatus = document.getElementById("login-status");
const passwordHint = loginPass.placeholder;
const passwordLabel = document.querySelector('label[for="login-password"]');
const originalPasswordLabel = passwordLabel.textContent;

// يظهر هذا التوضيح تحت حقل كلمة المرور أثناء التعديل فقط.
const passwordHelp = document.createElement("small");
passwordHelp.id = "login-password-help";
passwordHelp.className = "small-note";
passwordHelp.textContent = "Leave blank to keep your current password.";
passwordHelp.hidden = true;
loginPass.closest(".password-field").after(passwordHelp);

// إظهار وإخفاء كلمة المرور دون التأثير على بيانات النموذج.
function setPasswordVisibility(visible) {
    loginPass.type = visible ? "text" : "password";
    passwordToggle.classList.toggle("is-visible", visible);
    passwordToggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
    passwordToggle.setAttribute("title", visible ? "Hide password" : "Show password");
    passwordToggle.setAttribute("aria-pressed", String(visible));
}

passwordToggle.addEventListener("click", function () {
    setPasswordVisibility(loginPass.type !== "text");
});

let loginUsers = [];
let loginEditIndex = null; // null للإضافة، ورقم السجل للتعديل

// 2. نسترجع القائمة عند فتح الصفحة.
try {
    const saved = localStorage.getItem(storageKey);
    loginUsers = JSON.parse(saved ?? "[]");
    showLoginUsers();
} catch {
    loginBtn.disabled = true;
    loginSearch.disabled = true;
    loginList.replaceChildren();
    loginStatus.textContent = "Can't read saved profiles. Check browser storage and reload.";
}

// نحفظ نسخة جديدة حتى لا تتغير القائمة لو فشل الحفظ.
function saveLoginUsers(users) {
    try {
        localStorage.setItem(storageKey, JSON.stringify(users));
        loginUsers = users;
        return true;
    } catch {
        loginStatus.textContent = "Couldn't save changes. Check browser storage.";
        return false;
    }
}

// 3. نفس الزر يضيف مستخدماً أو يعدّل المستخدم المختار.
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    if (loginForm.inert || loginBtn.disabled) return;

    const name = loginName.value.trim();
    const email = loginEmail.value.trim();
    const password = loginPass.value;
    const editing = loginEditIndex !== null;
    const keepPassword = editing && password === "";
    const users = loginUsers.slice();

    loginForm.inert = loginList.inert = true;
    loginStatus.textContent = "Saving…";
    try {
        // إذا تركنا كلمة المرور فارغة وقت التعديل، نحتفظ بالبصمة السابقة.
        const pass = keepPassword
            ? users[loginEditIndex].pass
            : await hashPassword(password);

        if (editing) {
            users[loginEditIndex] = { name, email, pass };
        } else {
            users.push({ name, email, pass });
        }

        if (saveLoginUsers(users)) {
            loginForm.reset();
            if (editing) {
                loginStatus.textContent = keepPassword
                    ? "Profile updated. Password unchanged."
                    : "Password updated.";
            } else {
                loginStatus.textContent = "Profile saved.";
                loginList.scrollTop = loginList.scrollHeight;
            }
        }
    } catch {
        loginStatus.textContent = "Could not process the sample password. Use localhost or HTTPS.";
    } finally {
        loginForm.inert = loginList.inert = false;
    }
});

// 4. البحث بالاسم أو البريد بدون تغيير رقم المستخدم في القائمة الأصلية.
loginSearch.addEventListener("input", showLoginUsers);

function showLoginUsers() {
    const search = loginSearch.value.trim().toLowerCase();
    loginList.replaceChildren();

    loginUsers.forEach(function (user, index) {
        if (!user.name.toLowerCase().includes(search) &&
            !user.email.toLowerCase().includes(search)) return;

        const row = loginRow.content.firstElementChild.cloneNode(true);
        row.querySelector("strong").textContent = user.name;
        row.querySelector(".login-info span").textContent = user.email;
        row.querySelector(".edit-user").onclick = () => editLoginUser(index);
        row.querySelector(".delete-user").onclick = () => deleteLoginUser(index);
        loginList.appendChild(row);
    });

    const count = loginList.children.length;
    if (count === 0) {
        loginStatus.textContent = search ? "No matching profiles." : "No saved profiles yet.";
    } else {
        loginStatus.textContent = count === 1 ? "1 profile" : count + " profiles";
    }
}

// 5. زر Edit يملأ الحقول ويحوّل SAVE إلى UPDATE.
function editLoginUser(index) {
    loginEditIndex = index;
    loginName.value = loginUsers[index].name;
    loginEmail.value = loginUsers[index].email;
    loginPass.value = "";
    setPasswordVisibility(false);
    loginPass.required = false;
    passwordLabel.textContent = "New password (optional)";
    loginPass.placeholder = "Enter a new password (10–30 characters)";
    passwordHelp.hidden = false;
    loginPass.setAttribute("aria-describedby", passwordHelp.id);
    loginBtn.textContent = "UPDATE";
    loginStatus.textContent = "Editing profile";
    loginForm.scrollIntoView({ block: "start" });
    loginName.focus({ preventScroll: true });
}

// 6. حذف السجل المختار فقط.
function deleteLoginUser(index) {
    const users = loginUsers.slice();
    users.splice(index, 1);
    if (!saveLoginUsers(users)) return;

    if (loginEditIndex === index) {
        loginForm.reset();
    } else {
        // حذف صف قبل الصف الجاري تعديله يغيّر رقمه بمقدار واحد.
        if (loginEditIndex !== null && index < loginEditIndex) loginEditIndex--;
        showLoginUsers();
    }
    loginStatus.textContent = "Profile deleted.";
}

// 7. زر RESET يلغي التعديل ويفرّغ الحقول والبحث دون حذف البيانات.
loginForm.addEventListener("reset", function () {
    loginEditIndex = null;
    setPasswordVisibility(false);
    loginBtn.textContent = "SAVE";
    loginPass.required = true;
    loginPass.placeholder = passwordHint;
    passwordLabel.textContent = originalPasswordLabel;
    passwordHelp.hidden = true;
    loginPass.removeAttribute("aria-describedby");
    loginSearch.value = "";
    if (!loginSearch.disabled) showLoginUsers();
});

// 8. نخزّن بصمة كلمة المرور التجريبية مع قيمة عشوائية.
async function hashPassword(password) {
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iterations = 600000;
    const key = await crypto.subtle.importKey(
        "raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]
    );
    const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256
    );
    return {
        salt: btoa(String.fromCharCode(...salt)),
        hash: btoa(String.fromCharCode(...new Uint8Array(bits))),
        iterations
    };
}
