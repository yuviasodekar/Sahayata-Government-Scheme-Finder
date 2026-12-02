if (localStorage.getItem("adminLoggedIn") !== "true") {
    window.location.href = "index.html";
}
function showPage(pageId, el) {

    document.querySelectorAll('.page-section').forEach(page => {
        page.style.display = 'none';
    });

    const targetPage = document.getElementById(pageId);

    if (targetPage) {
        targetPage.style.display = 'block';
    }

    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    if (el) {
        el.classList.add('active');
    }

    const pageTitle = document.getElementById('page-title');

    if (pageTitle) {
        pageTitle.innerText =
            pageId.charAt(0).toUpperCase() +
            pageId.slice(1);
    }
}


function addScheme(event) {
    event.preventDefault();
    const schemeData = {
        scheme_name:
            document.getElementById("name").value,
        scheme_type:
            document.getElementById("type").value,
        state:
            document.getElementById("state").value,
        category:
            document.getElementById("category").value,
        description:
            document.getElementById("desc").value,
        min_age:
            document.getElementById("minAge").value,
        max_age:
            document.getElementById("maxAge").value,
        gender:
            document.getElementById("gender").value,
        income_limit:
            document.getElementById("income").value,
        student:
            document.getElementById("student").value,
        farmer:
            document.getElementById("farmer").value,
        disability:
            document.getElementById("disability").value,
        widow:
            document.getElementById("widow").value,
        caste_category:
            document.getElementById("caste").value,
        benefit_amount:
            document.getElementById("benefitAmount").value,
        required_documents:
            document.getElementById("documents").value,
        last_date:
            document.getElementById("lastDate").value,
        apply_link:
            document.getElementById("applyLink").value
    };
    fetch(
    "http://127.0.0.1:5000/admin/add-scheme",
    {
    method:"POST",
    headers:{
    "Content-Type":"application/json"
    },
    body:JSON.stringify(schemeData)
    }
    )
    .then(res=>res.json())
    .then(data=>{
    alert(data.message);
    });
}

function openModal() {

    document.getElementById('modal').style.display = 'flex';

}

function closeModal() {

    document.getElementById('modal').style.display = 'none';

}

function logout() {
    const confirmLogout = confirm("Are you sure you want to logout?");

    if (confirmLogout) {
        // Remove admin login session
        localStorage.removeItem("adminLoggedIn");

        // Go back to the main user login page
        window.location.href = "index.html";
    }
}


const API_URL = "http://127.0.0.1:5000";

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Load actual admin notifications
async function loadAdminNotifications() {

    try {
        const res = await fetch(
            `${API_URL}/admin/notifications`
        );

        if (!res.ok) {
            throw new Error("Unable to load notifications");
        }

        const data = await res.json();

        const countElement = document.getElementById(
            "notification-count"
        );

        countElement.innerText = data.unread_count;

        // Hide count when there are no unread notifications
        countElement.style.display =
            data.unread_count > 0 ? "inline-block" : "none";

    } catch (error) {
        console.error("Notification error:", error);
    }
}


// Open notification box
async function showNotifications() {

    const modal = document.getElementById(
        "notificationModal"
    );

    const list = document.getElementById(
        "notificationList"
    );

    modal.style.display = "flex";

    list.innerHTML = "<p>Loading notifications...</p>";

    try {

        const res = await fetch(
            `${API_URL}/admin/notifications`
        );

        if (!res.ok) {
            throw new Error("Unable to load notifications");
        }

        const data = await res.json();

        if (data.notifications.length === 0) {

            list.innerHTML = `
                <div style="text-align:center; padding:25px;">
                    <i class="fa-regular fa-bell-slash"
                       style="font-size:30px; color:gray;"></i>

                    <p>No new notifications</p>
                </div>
            `;

        } else {

            list.innerHTML = data.notifications.map(n => `
                <div class="admin-notification-item"
                     style="
                        padding:12px;
                        margin-bottom:10px;
                        border-radius:10px;
                        background:${n.is_read == 0 ? '#eff6ff' : '#f8fafc'};
                        border-left:4px solid ${n.is_read == 0 ? '#2563eb' : '#cbd5e1'};
                     ">

                    <p style="margin:0 0 5px 0;">
                        ${escapeHTML(n.message)}
                    </p>

                    <small style="color:gray;">
                        ${escapeHTML(n.created_at)}
                    </small>

                    ${n.is_read == 0
                        ? '<span style="color:#2563eb; font-size:12px; display:block; margin-top:5px;">New</span>'
                        : '<span style="color:gray; font-size:12px; display:block; margin-top:5px;">Read</span>'
                    }

                </div>
            `).join("");

        }

        // Mark notifications as read after displaying them
        if (data.unread_count > 0) {

            await fetch(
                `${API_URL}/admin/notifications/read`,
                {
                    method: "POST"
                }
            );

            loadAdminNotifications();
        }

    } catch (error) {

        console.error(error);

        list.innerHTML = `
            <p style="color:red;">
                Unable to load notifications.
            </p>
        `;
    }
}


// Close notification box
function closeNotificationModal() {

    document.getElementById(
        "notificationModal"
    ).style.display = "none";

}


// Refresh notification count every 5 seconds
loadAdminNotifications();

setInterval(loadAdminNotifications, 5000);


loadAdminNotifications();

setInterval(
    loadAdminNotifications,
    5000
);

async function loadDashboard(){

    const res = await fetch(
        "http://127.0.0.1:5000/admin/dashboard"
    );

    const data = await res.json();

    document.getElementById("schemeCount").innerText =
        data.schemes;

    document.getElementById("applicationCount").innerText =
        data.applications;

    document.getElementById("userCount").innerText =
        data.users;

    document.getElementById("pendingCount").innerText =
        data.pending;
}
loadDashboard();

async function loadApprovedSchemes(){
    const res = await fetch("http://127.0.0.1:5000/admin/approved");
    const data = await res.json();
    let html="";

    data.forEach(app=>{
        html+=`
        <tr>
            <td>${app.scheme_name}</td>
            <td>${app.user_name}</td>
            <td>${app.status}</td>
        </tr>
        `;
    });
    document.getElementById("approvedSchemes").innerHTML=html;
}

async function loadPendingSchemes(){
    const res=await fetch("http://127.0.0.1:5000/admin/pending");
    const data=await res.json();
    let html="";
    data.forEach(app=>{
        html+=`
        <tr>
        <td>${app.scheme_name}</td>
        <td>-</td>
        <td>${app.status}</td>
        <td>
        <button onclick="updateStatus(${app.id},'Approved')">Approve</button>
        </td>
        </tr>
        `;
    });
    document.getElementById("pendingSchemes").innerHTML=html;

}

document.addEventListener(
    "DOMContentLoaded",
    ()=>{
        loadDashboard();
        loadAdminApplications();
        loadAdminNotifications();
        loadApprovedSchemes();
        loadPendingSchemes();
    }
);

async function loadAdminApplications() {

    try {

        const res = await fetch(
            `${API_URL}/admin/applications`
        );

        const data = await res.json();

        let table = "";

        data.forEach(app => {

            table += `
            <tr>
                <td>${escapeHTML(app.full_name || app.user_name)}</td>

                <td>${escapeHTML(app.scheme_name)}</td>

                <td>${escapeHTML(app.applied_date)}</td>

                <td>${escapeHTML(app.status)}</td>

                <td>
                    <button onclick="viewApplication(${app.id})">
                        View Details
                    </button>

                    <button onclick="updateStatus(${app.id}, 'Approved')">
                        Approve
                    </button>

                    <button onclick="updateStatus(${app.id}, 'Rejected')">
                        Reject
                    </button>
                </td>
            </tr>
            `;
        });

        document.getElementById(
            "adminApplications"
        ).innerHTML = table || `
            <tr>
                <td colspan="5">No applications found.</td>
            </tr>
        `;

    } catch (error) {

        console.error("Application loading error:", error);

    }
}


async function updateStatus(id, status) {

    let reason = "";

    if (status === "Rejected") {

        reason = prompt(
            "Enter the reason for rejecting this application:"
        );

        if (reason === null) {
            return;
        }

        reason = reason.trim();

        if (!reason) {
            alert("Please enter a rejection reason.");
            return;
        }
    }

    try {

        const res = await fetch(
            `${API_URL}/admin/update-status`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    application_id: id,
                    status: status,
                    reason: reason
                })
            }
        );

        const data = await res.json();

        if (!res.ok) {
            alert(data.message || "Unable to update status.");
            return;
        }

        alert(data.message);

        loadAdminApplications();
        loadDashboard();
        loadPendingSchemes();
        loadApprovedSchemes();
        loadAdminNotifications();

    } catch (error) {
        console.error("Status update error:", error);
        alert("Server connection error.");
    }
}



async function viewApplication(applicationId) {

    const modal = document.getElementById("modal");
    const details = document.getElementById("applicationDetails");

    modal.style.display = "flex";
    details.innerHTML = "Loading applicant details...";

    try {
        const res = await fetch(
            `${API_URL}/admin/application/${applicationId}`
        );

        if (!res.ok) {
            throw new Error("Unable to fetch applicant details");
        }

        const applicant = await res.json();

        let html = "";

        // Display applicant information
        for (const [key, value] of Object.entries(applicant)) {

            if (key.toLowerCase() === "documents_json") {
                continue;
            }

            html += `
                <div style="padding:10px; border-bottom:1px solid #eee;">
                    <strong>${escapeHTML(
                        key.replaceAll("_", " ").toUpperCase()
                    )}:</strong>

                    ${escapeHTML(value ?? "Not provided")}
                </div>
            `;
        }

        // Display uploaded documents
        let documents = {};

        try {
            documents = JSON.parse(applicant.documents_json || "{}");
        } catch (error) {
            documents = {};
        }

        html += `
            <h3 style="margin-top:20px;">Uploaded Documents</h3>
        `;

        if (Object.keys(documents).length > 0) {

            for (const [documentName, filename] of Object.entries(documents)) {

                const documentUrl =
                    `${API_URL}/admin/application-document/${applicationId}/${encodeURIComponent(filename)}`;

                html += `
                    <div style="
                        padding:12px;
                        border:1px solid #ddd;
                        border-radius:8px;
                        margin:10px 0;
                        display:flex;
                        justify-content:space-between;
                        align-items:center;
                        gap:10px;
                    ">

                        <span>
                            <strong>${escapeHTML(documentName)}</strong>
                            <br>
                            <small>${escapeHTML(filename)}</small>
                        </span>

                        <a href="${documentUrl}"
                           target="_blank"
                           rel="noopener noreferrer"
                           style="
                               background:#2563eb;
                               color:white;
                               padding:8px 14px;
                               border-radius:6px;
                               text-decoration:none;
                           ">
                           View Document
                        </a>

                    </div>
                `;
            }

        } else {
            html += "<p>No documents uploaded.</p>";
        }

        details.innerHTML = html;

    } catch (error) {

        console.error("View details error:", error);

        details.innerHTML =
            '<p style="color:red;">Unable to load applicant details.</p>';
    }
}
