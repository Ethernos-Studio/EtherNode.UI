"""
文件API路由
"""

import os
import shutil
from pathlib import Path
from typing import List
from fastapi import APIRouter, UploadFile, File, HTTPException
from fastapi.responses import FileResponse

from app.core.project_manager import project_manager

router = APIRouter()


@router.post("/upload/{project_id}")
async def upload_file(project_id: str, file: UploadFile = File(...), path: str = ""):
    """上传文件到项目"""
    project = project_manager.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    # 安全检查：防止路径遍历
    safe_path = path.replace("..", "").strip("/\\")
    target_dir = Path(project.path) / "files" / safe_path
    target_dir.mkdir(parents=True, exist_ok=True)
    
    # 保存文件
    file_path = target_dir / file.filename
    
    try:
        with open(file_path, "wb") as f:
            content = await file.read()
            f.write(content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"文件保存失败: {str(e)}")
    
    return {
        "success": True,
        "filename": file.filename,
        "path": str(Path(safe_path) / file.filename).replace("\\", "/")
    }


@router.get("/download/{project_id}")
async def download_file(project_id: str, file_path: str):
    """下载项目文件"""
    project = project_manager.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    # 安全检查
    safe_path = file_path.replace("..", "").strip("/\\")
    full_path = Path(project.path) / "files" / safe_path

    # 确保文件在项目目录内
    project_files_dir = Path(project.path) / "files"
    try:
        full_path.relative_to(project_files_dir)
    except ValueError:
        raise HTTPException(status_code=403, detail="非法文件路径")

    if not full_path.exists() or not full_path.is_file():
        raise HTTPException(status_code=404, detail="文件不存在")

    return FileResponse(full_path)


@router.get("/download/{full_path:path}")
async def download_file_by_path(full_path: str):
    """通过完整路径下载文件 - 支持 {project_id}/files/{filename} 格式"""
    # 解析路径: {project_id}/files/{filename}
    path_parts = full_path.replace("..", "").strip("/\\").split("/")

    if len(path_parts) < 3 or path_parts[1] != "files":
        raise HTTPException(status_code=400, detail="无效的文件路径格式")

    project_id = path_parts[0]
    filename = "/".join(path_parts[2:])  # 支持子目录

    project = project_manager.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")

    # 构建完整路径
    file_full_path = Path(project.path) / "files" / filename

    # 确保文件在项目目录内
    project_files_dir = Path(project.path) / "files"
    try:
        file_full_path.relative_to(project_files_dir)
    except ValueError:
        raise HTTPException(status_code=403, detail="非法文件路径")

    if not file_full_path.exists() or not file_full_path.is_file():
        raise HTTPException(status_code=404, detail="文件不存在")

    return FileResponse(file_full_path)


@router.delete("/delete/{project_id}")
async def delete_file(project_id: str, file_path: str):
    """删除项目文件"""
    project = project_manager.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    safe_path = file_path.replace("..", "").strip("/\\")
    full_path = Path(project.path) / "files" / safe_path
    
    # 安全检查
    project_files_dir = Path(project.path) / "files"
    try:
        full_path.relative_to(project_files_dir)
    except ValueError:
        raise HTTPException(status_code=403, detail="非法文件路径")
    
    if not full_path.exists():
        raise HTTPException(status_code=404, detail="文件不存在")
    
    try:
        if full_path.is_file():
            full_path.unlink()
        else:
            shutil.rmtree(full_path)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"删除失败: {str(e)}")
    
    return {"success": True, "message": "文件已删除"}


@router.post("/mkdir/{project_id}")
async def create_directory(project_id: str, dir_path: str):
    """创建目录"""
    project = project_manager.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    safe_path = dir_path.replace("..", "").strip("/\\")
    full_path = Path(project.path) / "files" / safe_path
    
    # 安全检查
    project_files_dir = Path(project.path) / "files"
    try:
        full_path.relative_to(project_files_dir)
    except ValueError:
        raise HTTPException(status_code=403, detail="非法路径")
    
    full_path.mkdir(parents=True, exist_ok=True)
    
    return {"success": True, "message": "目录已创建"}
