from pathlib import Path

from database import connect

MIGRATIONS = Path(__file__).with_name("migrations")


def migrate(db):
    with db.transaction():
        db.execute("SELECT pg_advisory_xact_lock(hashtext('profile-website:migrate'))")
        db.execute("""
            CREATE TABLE IF NOT EXISTS schema_migrations (
                filename text PRIMARY KEY,
                applied_at timestamptz NOT NULL DEFAULT now()
            )
        """)
        applied = {row["filename"] for row in db.execute("SELECT filename FROM schema_migrations")}
        for path in sorted(MIGRATIONS.glob("*.sql")):
            if path.name in applied:
                continue
            db.execute(path.read_text(encoding="utf-8"))
            db.execute("INSERT INTO schema_migrations (filename) VALUES (%s)", (path.name,))
            print(f"执行迁移 {path.name}")


if __name__ == "__main__":
    with connect() as db:
        migrate(db)
    print("数据库迁移完成")
