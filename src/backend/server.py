import os
from typing import Annotated

import psycopg
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from database import connect


class Profile(BaseModel):
    name: str
    english_name: str
    headline: str
    intro_lines: list[str]
    portrait_url: str
    story: list[str]
    email: str


class GalleryItem(BaseModel):
    image_url: str
    motion_url: str | None


class Skill(BaseModel):
    name: str
    description: str


class Project(BaseModel):
    slug: str
    name: str
    category: str
    metric: str
    caption: str
    images: tuple[str, str, str]
    details: list[str]


class Home(BaseModel):
    profile: Profile
    gallery: list[list[GalleryItem]]
    skills: list[Skill]
    projects: list[Project]


app = FastAPI(
    title="个人网站 API",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
    swagger_ui_oauth2_redirect_url="/api/docs/oauth2-redirect",
    redoc_url=None,
)
origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in origins if origin.strip()],
    allow_methods=["GET"],
)


def read_db():
    with connect() as db:
        # 同一响应内的多个查询读取同一个快照。
        db.read_only = True
        db.isolation_level = psycopg.IsolationLevel.REPEATABLE_READ
        yield db


Database = Annotated[psycopg.Connection, Depends(read_db)]


@app.exception_handler(psycopg.OperationalError)
async def database_unavailable(request, exc):
    return JSONResponse(status_code=503, content={"detail": "数据库暂不可用"})


PROJECT_QUERY = """
    SELECT slug, name, category, metric, caption, images, details FROM projects
"""


@app.get("/api/home", summary="读取首页及项目弹窗内容")
def home(db: Database) -> Home:
    profile = db.execute("""
        SELECT name, english_name, headline, intro_lines, portrait_url, story, email
        FROM home_profile
    """).fetchone()
    if profile is None:
        raise HTTPException(503, "首页资料尚未配置")

    gallery = [[], []]
    for row in db.execute("""
        SELECT track, image_url, motion_url FROM gallery_items ORDER BY track, position
    """):
        gallery[row["track"] - 1].append(GalleryItem(**row))

    return Home(
        profile=Profile(**profile),
        gallery=gallery,
        skills=db.execute("SELECT name, description FROM skills ORDER BY position").fetchall(),
        projects=db.execute(PROJECT_QUERY + " ORDER BY position").fetchall(),
    )


@app.get("/api/projects/{slug}", summary="按项目标识读取单个项目")
def project(slug: str, db: Database) -> Project:
    row = db.execute(PROJECT_QUERY + " WHERE slug = %s", (slug,)).fetchone()
    if row is None:
        raise HTTPException(404, "项目不存在")
    return Project(**row)
