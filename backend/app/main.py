"""
EtherNode.UI Backend - FastAPI Application
时间复杂度: O(1) 初始化, O(n) 请求处理
空间复杂度: O(n) 节点存储
"""

import logging
import os
import sys
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

sys.path.insert(0, str(Path(__file__).parent))

from app.api import nodes, projects, files, workflow
from app.core.config import settings
from app.core.project_manager import project_manager


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理 - RAII模式"""
    # 启动时初始化
    os.makedirs(settings.PROJECTS_DIR, exist_ok=True)
    os.makedirs(settings.UPLOADS_DIR, exist_ok=True)
    project_manager.load_projects_index()
    yield
    # 关闭时清理
    project_manager.save_projects_index()


app = FastAPI(
    title="EtherNode.UI API",
    description="Portable AI Workflow Editor Backend",
    version="1.0.0",
    lifespan=lifespan
)

# CORS配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(nodes.router, prefix="/api/nodes", tags=["nodes"])
app.include_router(projects.router, prefix="/api/projects", tags=["projects"])
app.include_router(files.router, prefix="/api/files", tags=["files"])
app.include_router(workflow.router, prefix="/api/workflow", tags=["workflow"])

# 静态文件服务
os.makedirs(settings.UPLOADS_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOADS_DIR), name="uploads")


@app.get("/")
async def root():
    return {"message": "EtherNode.UI API", "version": "1.0.0"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
