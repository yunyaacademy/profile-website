import os
from pathlib import Path

import psycopg
from dotenv import load_dotenv
from psycopg.rows import dict_row

# 开发时只加载本地配置，避免本地文件缺失时误用服务器的 .env。
load_dotenv(Path(__file__).with_name(".env.development.local"))


def connect():
    url = os.getenv("DATABASE_URL")
    if not url:
        raise RuntimeError("请在环境变量或 .env.development.local 中设置 DATABASE_URL")
    return psycopg.connect(url, connect_timeout=5, row_factory=dict_row)
