from datetime import datetime
from flask import Flask, request, jsonify, send_from_directory
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash
import json
from flask_cors import CORS
import pandas as pd
import sqlite3
import os
from deep_translator import GoogleTranslator

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "*"}})
UPLOAD_FOLDER = os.path.join(
    os.path.dirname(__file__),
    "uploads",
    "applications"
)

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024

ALLOWED_EXTENSIONS = {"pdf", "jpg", "jpeg", "png"}


def allowed_file(filename):

    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower()
        in ALLOWED_EXTENSIONS
    )

# Load Excel once
def load_schemes():
    return pd.read_excel(
        os.path.join(
            os.path.dirname(__file__),
            "AI_Poverty_Scheme_Database_150_Schemes.xlsx"
        )
    )
def translate_text(text, language):
    try:
        return GoogleTranslator(
            source="auto",
            target=language
        ).translate(str(text))
    except:
        return text
    
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB = os.path.join(BASE_DIR, "database.db")

def db():
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    return conn


def match_scheme(user, scheme):
    """Return True only when the profile satisfies the scheme rules."""
    try:
        def value(row, key, default=""):
            raw = row.get(key, default)
            if pd.isna(raw):
                return default
            return str(raw).strip()

        age = int(user.get("age", 0))
        income = int(user.get("income", 0))
        user_gender = value(user, "gender").lower()
        occupation = value(user, "occupation").lower()
        user_state = value(user, "state").lower()
        user_disability = value(user, "disability", "no").lower()
        user_widow = value(user, "widow", "no").lower()
        user_caste = value(user, "caste").lower()

        if age < int(scheme["Min_Age"]) or age > int(scheme["Max_Age"]):
            return False

        scheme_gender = value(scheme, "Gender", "Any").lower()
        if scheme_gender not in ("any", user_gender):
            return False

        category = value(scheme, "Category").lower()

        # Category is also an eligibility rule. Do not show farmer schemes
        # to non-farmers just because the spreadsheet says Farmer = Any.
        if category == "farmer" and occupation != "farmer":
            return False
        if category in ("student", "scholarship") and occupation != "student":
            return False
        if category == "women" and user_gender != "female":
            return False

        # Student eligibility
        student_rule = value(scheme, "Student", "Any").lower()
        is_student = occupation == "student"

        if student_rule == "yes" and not is_student:
            return False

        # Farmer eligibility
        farmer_rule = value(scheme, "Farmer", "Any").lower()
        is_farmer = occupation == "farmer"

        if farmer_rule == "yes" and not is_farmer:
            return False

        scheme_disability = value(scheme, "Disability", "Any").lower()
        if scheme_disability not in ("any", user_disability):
            return False

        scheme_widow = value(scheme, "Widow", "Any").lower()
        if user_gender != "female" and scheme_widow == "yes":
            return False
        if scheme_widow not in ("any", user_widow):
            return False

        try:
            income_limit = int(scheme["Income_Limit"])
        except (TypeError, ValueError):
            income_limit = 999999999
        if income > income_limit:
            return False

        scheme_state = value(scheme, "State").lower()
        if scheme_state != "all india" and scheme_state != user_state:
            return False

        scheme_caste = value(scheme, "Caste_Category", "Any").lower()
        if scheme_caste != "any" and user_caste != scheme_caste:
            return False

        # Life Event is optional and should not reject an otherwise eligible scheme.

        return True

    except Exception as e:
        print("SCHEME MATCH ERROR:", e)
        return False

@app.route("/match-schemes", methods=["POST"])
def match_schemes():

    user = request.get_json() or {}
    print("USER RECEIVED:", user)

    match_mode = str(user.get("match_mode", "profile")).strip().lower()

    selected_event = str(user.get("life_event", "")).strip().lower()
    selected_event = " ".join(selected_event.split())

    # Situation mode requires a selected situation.
    if match_mode == "situation" and not selected_event:
        return jsonify([])

    schemes = load_schemes()
    print("TOTAL SCHEMES:", len(schemes))

    results = []

    for _, scheme in schemes.iterrows():

        # First check the user's normal profile eligibility.
        if not match_scheme(user, scheme):
            continue

        # Apply the selected situation only in Situation Finder.
        if match_mode == "situation":

            raw_event = scheme.get("Life_Event", "")

            if pd.isna(raw_event):
                scheme_event = ""
            else:
                scheme_event = " ".join(
                    str(raw_event).strip().lower().split()
                )

            if scheme_event != selected_event:
                continue

        print("Matched:", scheme["Scheme_Name"])

        results.append({
            "Scheme_ID": scheme["Scheme_ID"],
            "scheme_name": scheme["Scheme_Name"],
            "category": scheme["Category"],
            "description": scheme["Description"],
            "benefits": scheme["Benefits"],
            "required_documents": scheme["Required_Documents"],
            "last_date": None if pd.isna(scheme["Last_Date"]) else str(scheme["Last_Date"]),
            "apply_link": scheme["Apply_Link"]
        })

    print("MATCH MODE:", match_mode)
    print("FINAL RESULT COUNT:", len(results))

    return jsonify(results)

@app.route("/status/<username>")
def status(username):
    conn = db()
    cur = conn.cursor()

    cur.execute("""
        SELECT *
        FROM applications
        WHERE user_name = ? COLLATE NOCASE
        ORDER BY id DESC
    """, (username.strip(),))

    rows = cur.fetchall()
    conn.close()

    return jsonify([dict(row) for row in rows])

@app.route("/apply", methods=["POST"])
def apply():

    data = request.form

    username = data.get("user_name", "").strip()
    scheme_id = data.get("scheme_id", "").strip()

    # Check required personal information
    required_fields = [
        "full_name",
        "age",
        "gender",
        "occupation",
        "address",
        "income",
        "state"
    ]

    for field in required_fields:

        if not data.get(field, "").strip():
            return jsonify({
                "message": f"Please fill {field.replace('_', ' ')}."
            }), 400

    # Find the actual scheme and its required documents
    schemes = load_schemes()

    scheme_row = schemes[
        schemes["Scheme_ID"].astype(str) == scheme_id
    ]

    if scheme_row.empty:
        return jsonify({"message": "Invalid scheme."}), 404

    scheme = scheme_row.iloc[0]

    scheme_name = str(scheme["Scheme_Name"])

    required_docs = str(scheme["Required_Documents"])

    if required_docs.lower() == "nan":
        required_docs = ""

    document_names = [
        item.strip()
        for item in required_docs.split(",")
        if item.strip()
    ]

    # Validate every required document
    uploaded_files = {}

    for i, document_name in enumerate(document_names):

        file = request.files.get(f"document_{i}")

        if not file or not file.filename:
            return jsonify({
                "message": f"Please upload {document_name}."
            }), 400

        if not allowed_file(file.filename):
            return jsonify({
                "message": "Only PDF, JPG, JPEG and PNG files are allowed."
            }), 400

        uploaded_files[document_name] = file

    conn = db()
    cur = conn.cursor()

    try:

        # Prevent duplicate applications
        cur.execute("""
            SELECT id
            FROM applications
            WHERE user_name=? AND scheme_id=?
        """, (username, scheme_id))

        if cur.fetchone():
            return jsonify({
                "message": "You have already applied for this scheme."
            }), 400

        # Insert application details
        cur.execute("""
            INSERT INTO applications
            (
                user_name,
                age,
                state,
                income,
                scheme_id,
                scheme_name,
                status,
                applied_date,
                full_name,
                gender,
                occupation,
                address,
                caste,
                disability,
                widow
            )
            VALUES (?, ?, ?, ?, ?, ?, 'Pending', ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            username,
            int(data["age"]),
            data["state"],
            int(data["income"]),
            scheme_id,
            scheme_name,
            datetime.now().strftime("%d-%m-%Y"),
            data["full_name"],
            data["gender"],
            data["occupation"],
            data["address"],
            data.get("caste", ""),
            data.get("disability", ""),
            data.get("widow", "")
        ))

        application_id = cur.lastrowid

        # Save uploaded documents in a private folder
        application_folder = os.path.join(
            UPLOAD_FOLDER,
            str(application_id)
        )

        os.makedirs(application_folder, exist_ok=True)

        saved_documents = {}

        for i, (document_name, file) in enumerate(
            uploaded_files.items()
        ):

            safe_name = secure_filename(file.filename)

            stored_name = f"document_{i}_{safe_name}"

            file_path = os.path.join(
                application_folder,
                stored_name
            )

            file.save(file_path)

            saved_documents[document_name] = stored_name

        # Save document information in database
        cur.execute("""
            UPDATE applications
            SET documents_json=?
            WHERE id=?
        """, (
            json.dumps(saved_documents),
            application_id
        ))

        # User notification
        cur.execute("""
            INSERT INTO notifications (user_name, message)
            VALUES (?, ?)
        """, (
            username,
            f"Your application for {scheme_name} "
            "has been submitted and is pending review."
        ))

        # Admin notification from Problem 2
        # Keep this block if your admin_notifications table exists.
        cur.execute("""
            INSERT INTO admin_notifications
            (application_id, message, is_read, created_at)
            VALUES (?, ?, 0, ?)
        """, (
            application_id,
            f"New application received from {username} "
            f"for {scheme_name}",
            datetime.now().strftime("%d-%m-%Y %I:%M %p")
        ))

        conn.commit()

        return jsonify({
            "success": True,
            "message": "Application submitted successfully.",
            "application_id": application_id
        })

    except Exception as e:

        conn.rollback()

        print("APPLICATION ERROR:", e)

        return jsonify({
            "message": "Application could not be submitted."
        }), 500

    finally:
        conn.close()

@app.route("/notifications/<username>")
def notifications(username):
    conn = db()
    cur = conn.cursor()

    cur.execute("SELECT * FROM notifications WHERE user_name=? ORDER BY id DESC", (username,))
    rows = cur.fetchall()
    conn.close()

    return jsonify([dict(r) for r in rows])

# REGISTER NEW USER
@app.route("/user/register", methods=["POST"])
def register_user():

    data = request.get_json() or {}

    username = data.get("username", "").strip()
    password = data.get("password", "")

    if len(username) < 3:
        return jsonify({
            "message": "Username must contain at least 3 characters."
        }), 400

    if len(password) < 8:
        return jsonify({
            "message": "Password must contain at least 8 characters."
        }), 400

    conn = db()
    cur = conn.cursor()

    try:
        cur.execute("""
            INSERT INTO users (username, password_hash, profile_json)
            VALUES (?, ?, ?)
        """, (
            username,
            generate_password_hash(password),
            "{}"
        ))

        conn.commit()

        return jsonify({
            "success": True,
            "message": "Account created successfully."
        })

    except sqlite3.IntegrityError:
        return jsonify({
            "message": "This username already exists."
        }), 409

    finally:
        conn.close()


# LOGIN EXISTING USER
@app.route("/user/login", methods=["POST"])
def user_login():

    data = request.get_json() or {}

    username = data.get("username", "").strip()
    password = data.get("password", "")

    conn = db()
    cur = conn.cursor()

    cur.execute("""
        SELECT * FROM users
        WHERE username = ? COLLATE NOCASE
    """, (username,))

    user = cur.fetchone()
    conn.close()

    if not user or not user["password_hash"]:
        return jsonify({
            "message": "Invalid username or password."
        }), 401

    if not check_password_hash(user["password_hash"], password):
        return jsonify({
            "message": "Invalid username or password."
        }), 401

    try:
        profile = json.loads(user["profile_json"] or "{}")
    except:
        profile = {}

    return jsonify({
        "success": True,
        "username": user["username"],
        "profile": profile
    })


# SAVE OR UPDATE USER PROFILE
@app.route("/user/profile", methods=["POST"])
def save_user_profile():

    data = request.get_json() or {}

    username = data.get("username", "").strip()
    profile = data.get("profile", {})

    if not username:
        return jsonify({
            "message": "User not identified."
        }), 400

    conn = db()
    cur = conn.cursor()

    cur.execute("""
        UPDATE users
        SET name = ?,
            age = ?,
            gender = ?,
            state = ?,
            income = ?,
            profile_json = ?
        WHERE username = ? COLLATE NOCASE
    """, (
        profile.get("name"),
        profile.get("age"),
        profile.get("gender"),
        profile.get("state"),
        profile.get("income"),
        json.dumps(profile),
        username
    ))

    if cur.rowcount == 0:
        conn.close()
        return jsonify({
            "message": "User account not found."
        }), 404

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": "Profile saved successfully."
    })

@app.route("/admin/applications")
def admin_applications():

    conn = db()
    cur = conn.cursor()

    cur.execute("""
        SELECT *
        FROM applications
        ORDER BY id DESC
    """)

    rows = cur.fetchall()
    conn.close()

    return jsonify([dict(r) for r in rows])

@app.route("/admin/application/<int:application_id>")
def get_application_details(application_id):

    conn = db()
    cur = conn.cursor()

    cur.execute(
        "SELECT * FROM applications WHERE id=?",
        (application_id,)
    )

    row = cur.fetchone()
    conn.close()

    if row is None:
        return jsonify({"message": "Application not found"}), 404

    return jsonify(dict(row))
@app.route("/admin/application-document/<int:application_id>/<path:filename>")
def view_application_document(application_id, filename):

    application_folder = os.path.join(
        UPLOAD_FOLDER,
        str(application_id)
    )

    file_path = os.path.join(application_folder, filename)

    if not os.path.isfile(file_path):
        return jsonify({"message": "Document not found"}), 404

    return send_from_directory(
        application_folder,
        filename,
        as_attachment=False
    )
@app.route("/admin/pending")
def pending():
    conn = db()
    cur = conn.cursor()

    cur.execute("""
    SELECT *
    FROM applications
    WHERE status='Pending'
    ORDER BY id DESC
    """)

    rows = cur.fetchall()
    conn.close()

    return jsonify([dict(r) for r in rows])

@app.route("/admin/approved")
def approved():
    conn = db()
    cur = conn.cursor()

    cur.execute("""
    SELECT *
    FROM applications
    WHERE status='Approved'
    ORDER BY id DESC
    """)

    rows = cur.fetchall()
    conn.close()

    return jsonify([dict(r) for r in rows])


@app.route("/admin/update-status", methods=["POST"])
def update_status():

    data = request.get_json() or {}

    application_id = data.get("application_id")
    status = data.get("status")
    reason = data.get("reason", "").strip()

    if status not in ["Approved", "Rejected"]:
        return jsonify({"message": "Invalid status."}), 400

    if status == "Rejected" and not reason:
        return jsonify({
            "message": "Please provide a rejection reason."
        }), 400

    conn = db()
    cur = conn.cursor()

    try:
        # Add rejection_reason column if it does not exist
        columns = [
            row["name"]
            for row in cur.execute(
                "PRAGMA table_info(applications)"
            ).fetchall()
        ]

        if "rejection_reason" not in columns:
            cur.execute("""
                ALTER TABLE applications
                ADD COLUMN rejection_reason TEXT
            """)

        cur.execute("""
            SELECT user_name, scheme_name
            FROM applications
            WHERE id = ?
        """, (application_id,))

        application = cur.fetchone()

        if not application:
            return jsonify({
                "message": "Application not found."
            }), 404

        username = application["user_name"]
        scheme_name = application["scheme_name"]

        cur.execute("""
            UPDATE applications
            SET status = ?, rejection_reason = ?
            WHERE id = ?
        """, (
            status,
            reason if status == "Rejected" else None,
            application_id
        ))

        if status == "Rejected":
            message = (
                f"Your application for {scheme_name} was rejected. "
                f"Reason: {reason}"
            )
        else:
            message = (
                f"Your application for {scheme_name} has been approved."
            )

        cur.execute("""
            INSERT INTO notifications (user_name, message)
            VALUES (?, ?)
        """, (username, message))

        conn.commit()

        return jsonify({
            "success": True,
            "message": "Application status updated successfully."
        })

    except Exception as e:
        conn.rollback()
        print("STATUS UPDATE ERROR:", e)

        return jsonify({
            "message": "Unable to update application status."
        }), 500

    finally:
        conn.close()


ADMIN_USERNAME = "admin"
ADMIN_PASSWORD = "admin123"

@app.route("/admin/add-scheme", methods=["POST"])
def add_scheme():

    data = request.json

    file = os.path.join(
        os.path.dirname(__file__),
        "AI_Poverty_Scheme_Database_150_Schemes.xlsx"
    )

    df = pd.read_excel(file)

    new_row = {
        "Scheme_ID": len(df) + 1,
        "Scheme_Name": data["scheme_name"],
        "Scheme_Type": data["scheme_type"],
        "State": data["state"],
        "Category": data["category"],
        "Description": data["description"],
        "Min_Age": data["min_age"],
        "Max_Age": data["max_age"],
        "Gender": data["gender"],
        "Income_Limit": data["income_limit"],
        "Student": data["student"],
        "Farmer": data["farmer"],
        "Disability": data["disability"],
        "Widow": data["widow"],
        "Caste_Category": data["caste_category"],
        "Benefits": data["benefits"],
        "Benefit_Amount": data.get("benefit_amount", 0),
        "Required_Documents": data["required_documents"],
        "Last_Date": data["last_date"],
        "Apply_Link": data["apply_link"]
    }

    df.loc[len(df)] = new_row
    df.to_excel(file, index=False)

    return {"message": "Scheme added successfully"}

@app.route("/admin/login", methods=["POST"])
def admin_login():

    data = request.json

    if (
        data["username"] == ADMIN_USERNAME and
        data["password"] == ADMIN_PASSWORD
    ):
        return {"success": True}

    return {"success": False}
@app.route("/admin/dashboard")
def admin_dashboard():

    conn = db()
    cur = conn.cursor()

    cur.execute(
        "SELECT COUNT(DISTINCT user_name) FROM applications"
    )
    users = cur.fetchone()[0]

    cur.execute(
        "SELECT COUNT(*) FROM applications"
    )
    applications = cur.fetchone()[0]

    cur.execute(
        "SELECT COUNT(*) FROM applications WHERE status='Pending'"
    )
    pending = cur.fetchone()[0]

    cur.execute(
        "SELECT COUNT(*) FROM applications WHERE status='Approved'"
    )
    approved = cur.fetchone()[0]

    cur.execute(
        "SELECT COUNT(*) FROM applications WHERE status='Rejected'"
    )
    rejected = cur.fetchone()[0]
    df = load_schemes()
    schemes = len(df)

    conn.close()
    return jsonify({
        "schemes": schemes,
        "users": users,
        "applications": applications,
        "pending": pending,
        "approved": approved,
        "rejected": rejected
    })

@app.route("/user/analytics/<username>")
def user_analytics(username):
    conn = db()
    cur = conn.cursor()

    cur.execute("""
        SELECT
            COUNT(*) AS applied,
            SUM(CASE WHEN LOWER(status) = 'approved' THEN 1 ELSE 0 END) AS approved,
            SUM(CASE WHEN LOWER(status) = 'pending' THEN 1 ELSE 0 END) AS pending,
            SUM(CASE WHEN LOWER(status) = 'rejected' THEN 1 ELSE 0 END) AS rejected
        FROM applications
        WHERE user_name = ? COLLATE NOCASE
    """, (username.strip(),))

    row = cur.fetchone()
    conn.close()

    return jsonify({
        "applied": row["applied"] or 0,
        "approved": row["approved"] or 0,
        "pending": row["pending"] or 0,
        "rejected": row["rejected"] or 0
    })

@app.route("/")
def home():
    return "AI Poverty Scheme API is running!"
print(app.url_map)

@app.route("/admin/notifications")
def get_admin_notifications():

    conn = db()
    cur = conn.cursor()

    cur.execute("""
        SELECT *
        FROM admin_notifications
        ORDER BY id DESC
        LIMIT 50
    """)

    rows = cur.fetchall()

    cur.execute("""
        SELECT COUNT(*)
        FROM admin_notifications
        WHERE is_read = 0
    """)

    unread_count = cur.fetchone()[0]

    conn.close()

    return jsonify({
        "notifications": [dict(row) for row in rows],
        "unread_count": unread_count
    })
@app.route("/admin/notifications/read", methods=["POST"])
def mark_admin_notifications_read():

    conn = db()
    cur = conn.cursor()

    cur.execute("""
        UPDATE admin_notifications
        SET is_read = 1
        WHERE is_read = 0
    """)

    conn.commit()
    conn.close()

    return jsonify({
        "success": True,
        "message": "Notifications marked as read"
    })
@app.route("/health")
def health():
    return jsonify({
        "status": "success",
        "message": "Server is running"
    })
if __name__ == "__main__":
    app.run(
        host="127.0.0.1",
        port=5000,
        debug=True
    )