import sqlite3

conn = sqlite3.connect("database.db")
cur = conn.cursor()

cur.execute("""
CREATE TABLE IF NOT EXISTS applications (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 user_name TEXT,
 age INTEGER,
 state TEXT,
 income INTEGER,
 scheme_id TEXT,
 scheme_name TEXT,
 status TEXT DEFAULT 'Pending',
 rejection_reason TEXT,
 applied_date TEXT
)
""")
# Add new application columns without deleting old records

existing_columns = {
    row[1] for row in cur.execute(
        "PRAGMA table_info(applications)"
    ).fetchall()
}

new_columns = {
    "full_name": "TEXT",
    "gender": "TEXT",
    "occupation": "TEXT",
    "address": "TEXT",
    "caste": "TEXT",
    "disability": "TEXT",
    "widow": "TEXT",
    "documents_json": "TEXT"
}

for column, data_type in new_columns.items():

    if column not in existing_columns:

        cur.execute(
            f"ALTER TABLE applications ADD COLUMN {column} {data_type}"
        )

cur.execute("""
CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 name TEXT,
 age INTEGER,
 gender TEXT,
 state TEXT,
 income INTEGER
)
""")


# Add account fields to existing users table
existing_user_columns = {
    row[1] for row in cur.execute(
        "PRAGMA table_info(users)"
    ).fetchall()
}

user_new_columns = {
    "username": "TEXT",
    "password_hash": "TEXT",
    "profile_json": "TEXT"
}

for column, data_type in user_new_columns.items():
    if column not in existing_user_columns:
        cur.execute(
            f"ALTER TABLE users ADD COLUMN {column} {data_type}"
        )

# Prevent duplicate usernames
cur.execute("""
    CREATE UNIQUE INDEX IF NOT EXISTS
    idx_users_username
    ON users(username COLLATE NOCASE)
    WHERE username IS NOT NULL
""")


cur.execute("""
CREATE TABLE IF NOT EXISTS admins (
 id INTEGER PRIMARY KEY AUTOINCREMENT,
 username TEXT,
 password TEXT
)
""")

cur.execute("""
INSERT INTO admins(username,password)
SELECT 'admin','admin123'
WHERE NOT EXISTS
(
SELECT 1 FROM admins WHERE username='admin'
)
""")

cur.execute("""
CREATE TABLE IF NOT EXISTS notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_name TEXT,
    message TEXT
)
""")

cur.execute("""
CREATE TABLE IF NOT EXISTS admin_notifications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    application_id INTEGER,
    message TEXT NOT NULL,
    is_read INTEGER DEFAULT 0,
    created_at TEXT
)
""")

conn.commit()
conn.close()

print("Database created successfully!")