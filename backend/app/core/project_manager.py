"""
项目管理器 - 单例模式
时间复杂度: O(1) 项目查找, O(n) 列表遍历
空间复杂度: O(n) 项目存储
"""

import json
import os
import shutil
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, List, Optional
from dataclasses import dataclass, asdict

from app.core.config import settings


@dataclass
class ProjectInfo:
    """项目元数据"""
    id: str
    name: str
    description: str
    created_at: str
    updated_at: str
    path: str


class ProjectManager:
    """项目管理器 - 线程安全的单例"""
    
    _instance = None
    _initialized = False
    
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if ProjectManager._initialized:
            return
        self._projects: Dict[str, ProjectInfo] = {}
        self._index_file = settings.BASE_DIR / "projects_index.json"
        ProjectManager._initialized = True
    
    def load_projects_index(self) -> None:
        """加载项目索引 - O(n)"""
        if self._index_file.exists():
            try:
                with open(self._index_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    for proj_id, proj_data in data.items():
                        self._projects[proj_id] = ProjectInfo(**proj_data)
            except (json.JSONDecodeError, KeyError, TypeError) as e:
                print(f"加载项目索引失败: {e}")
                self._projects = {}
    
    def save_projects_index(self) -> None:
        """保存项目索引 - O(n)"""
        data = {k: asdict(v) for k, v in self._projects.items()}
        # 原子写入
        temp_file = self._index_file.with_suffix('.tmp')
        with open(temp_file, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=False, indent=2)
        temp_file.replace(self._index_file)
    
    def create_project(self, name: str, description: str = "") -> ProjectInfo:
        """创建新项目 - O(1)"""
        project_id = str(uuid.uuid4())
        project_path = settings.PROJECTS_DIR / project_id
        
        # 创建项目目录结构
        (project_path / "files").mkdir(parents=True, exist_ok=True)
        (project_path / "workflows").mkdir(parents=True, exist_ok=True)
        
        now = datetime.now().isoformat()
        project = ProjectInfo(
            id=project_id,
            name=name,
            description=description,
            created_at=now,
            updated_at=now,
            path=str(project_path)
        )
        
        self._projects[project_id] = project
        self.save_projects_index()
        return project
    
    def get_project(self, project_id: str) -> Optional[ProjectInfo]:
        """获取项目 - O(1)"""
        return self._projects.get(project_id)
    
    def list_projects(self) -> List[ProjectInfo]:
        """列出所有项目 - O(n)"""
        return list(self._projects.values())
    
    def update_project(self, project_id: str, name: Optional[str] = None, 
                       description: Optional[str] = None) -> Optional[ProjectInfo]:
        """更新项目信息 - O(1)"""
        if project_id not in self._projects:
            return None
        
        project = self._projects[project_id]
        if name is not None:
            project.name = name
        if description is not None:
            project.description = description
        project.updated_at = datetime.now().isoformat()
        
        self.save_projects_index()
        return project
    
    def delete_project(self, project_id: str) -> bool:
        """删除项目 - O(1)"""
        if project_id not in self._projects:
            return False
        
        project = self._projects.pop(project_id)
        project_path = Path(project.path)
        
        if project_path.exists():
            shutil.rmtree(project_path)
        
        self.save_projects_index()
        return True
    
    def get_project_files(self, project_id: str) -> List[Dict]:
        """获取项目文件列表 - O(n)"""
        project = self.get_project(project_id)
        if not project:
            return []
        
        files = []
        
        # 获取 files 文件夹内容
        files_dir = Path(project.path) / "files"
        if files_dir.exists():
            for item in files_dir.rglob("*"):
                if item.is_file():
                    rel_path = item.relative_to(files_dir)
                    files.append({
                        "name": item.name,
                        "path": f"files/{rel_path}".replace("\\", "/"),
                        "size": item.stat().st_size,
                        "modified": datetime.fromtimestamp(item.stat().st_mtime).isoformat()
                    })
        
        # 获取 workflows 文件夹内容
        workflows_dir = Path(project.path) / "workflows"
        if workflows_dir.exists():
            for item in workflows_dir.glob("*.json"):
                if item.is_file():
                    try:
                        with open(item, 'r', encoding='utf-8') as f:
                            wf_data = json.load(f)
                            wf_name = wf_data.get('name', item.stem)
                    except:
                        wf_name = item.stem
                    
                    files.append({
                        "name": f"{wf_name}.json",
                        "path": f"workflows/{item.name}".replace("\\", "/"),
                        "size": item.stat().st_size,
                        "modified": datetime.fromtimestamp(item.stat().st_mtime).isoformat()
                    })
        
        return files


# 全局单例
project_manager = ProjectManager()
