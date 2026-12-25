import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from database import connect
from migrate import migrate
from server import app, read_db

PUBLIC = Path(__file__).resolve().parents[2] / "frontend" / "public"


class HomeTests(unittest.TestCase):
    def setUp(self):
        self.db = self.enterContext(connect())
        if self.db.info.host not in {"localhost", "127.0.0.1", "::1"}:
            self.fail("请使用本地测试数据库")
        self.enterContext(self.db.transaction(force_rollback=True))
        self.db.execute("CREATE SCHEMA home_test")
        self.db.execute("SET LOCAL search_path TO home_test")
        migrate(self.db)
        app.dependency_overrides[read_db] = lambda: self.db
        self.addCleanup(app.dependency_overrides.pop, read_db)
        self.client = self.enterContext(TestClient(app))

    def test_home_content_and_assets(self):
        response = self.client.get("/api/home")
        self.assertEqual(response.status_code, 200)
        home = response.json()
        profile = home["profile"]
        self.assertEqual(profile["name"], "许嘉禾")
        self.assertEqual(len(profile["story"]), 2)
        self.assertEqual(len(profile["intro_lines"]), 4)
        self.assertEqual([len(track) for track in home["gallery"]], [11, 10])
        items = [item for track in home["gallery"] for item in track]
        assets = [profile["portrait_url"]]
        for i, item in enumerate(items):
            self.assertEqual(item["image_url"], f"/gallery/{i}.webp")
            self.assertEqual(item["motion_url"], None if i == 8 else f"/gallery/{i}-motion.webp")
            assets.extend(path for path in item.values() if path)
        self.assertEqual(
            [skill["name"] for skill in home["skills"]],
            ["用户研究", "产品设计", "提示词与上下文管理", "智能体与工具接入", "内容与交互原型"],
        )
        self.assertEqual([p["metric"] for p in home["projects"]], ["800+", "70%", "7"])
        for project in home["projects"]:
            assets.extend(project["images"])
            self.assertEqual(len(project["details"]), 2)
            detail = self.client.get(f"/api/projects/{project['slug']}")
            self.assertEqual(detail.status_code, 200)
            self.assertEqual(detail.json(), project)
        self.assertEqual(len(set(assets)), 51)
        for path in assets:
            self.assertTrue((PUBLIC / path.lstrip("/")).is_file(), path)

    def test_repeat_migration_preserves_changes_and_order(self):
        self.db.execute("UPDATE projects SET position = 4, metric = '900+' WHERE position = 1")
        migrate(self.db)
        projects = self.client.get("/api/home").json()["projects"]
        self.assertEqual([p["metric"] for p in projects], ["70%", "7", "900+"])

    def test_errors_and_read_only_routes(self):
        self.assertEqual(self.client.get("/api/projects/unknown").status_code, 404)
        self.assertEqual(self.client.post("/api/home").status_code, 405)
        self.assertEqual(self.client.delete("/api/projects/pet-shop-ai").status_code, 405)
        self.db.execute("DELETE FROM home_profile")
        self.assertEqual(self.client.get("/api/home").status_code, 503)
