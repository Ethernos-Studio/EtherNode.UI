"""
项目API路由
"""

from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.core.project_manager import project_manager, ProjectInfo

router = APIRouter()


class CreateProjectRequest(BaseModel):
    name: str
    description: str = ""


class UpdateProjectRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None


@router.post("/create", response_model=ProjectInfo)
async def create_project(request: CreateProjectRequest) -> ProjectInfo:
    """创建新项目"""
    if not request.name or not request.name.strip():
        raise HTTPException(status_code=400, detail="项目名称不能为空")
    return project_manager.create_project(request.name.strip(), request.description)


@router.get("/list", response_model=List[ProjectInfo])
async def list_projects() -> List[ProjectInfo]:
    """获取项目列表"""
    return project_manager.list_projects()


@router.get("/{project_id}", response_model=ProjectInfo)
async def get_project(project_id: str) -> ProjectInfo:
    """获取项目详情"""
    project = project_manager.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    return project


@router.put("/{project_id}", response_model=ProjectInfo)
async def update_project(project_id: str, request: UpdateProjectRequest) -> ProjectInfo:
    """更新项目信息"""
    project = project_manager.update_project(
        project_id, 
        name=request.name, 
        description=request.description
    )
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    return project


@router.delete("/{project_id}")
async def delete_project(project_id: str):
    """删除项目"""
    success = project_manager.delete_project(project_id)
    if not success:
        raise HTTPException(status_code=404, detail="项目不存在")
    return {"success": True, "message": "项目已删除"}


@router.get("/{project_id}/files")
async def get_project_files(project_id: str):
    """获取项目文件列表"""
    project = project_manager.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    return project_manager.get_project_files(project_id)
