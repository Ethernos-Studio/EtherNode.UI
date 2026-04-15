"""
工作流API路由 - 节点执行引擎
时间复杂度: O(n*m) n=节点数, m=连接数
空间复杂度: O(n) 执行状态存储
"""

import asyncio
import base64
import json
import time
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Set
from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel
import httpx
import aiofiles

from app.core.project_manager import project_manager
from app.models.nodes import (
    NodeInstance, Connection, Workflow, NodeExecutionResult,
    NodeType, NODE_DEFINITIONS, PortType
)

# 图片保存辅助函数
async def save_image_to_project(image_url: str, project_id: str, filename_prefix: str = "generated") -> Optional[str]:
    """
    下载图片并保存到项目目录
    返回: 项目内相对路径 或 None
    """
    try:
        project = project_manager.get_project(project_id)
        if not project:
            return None
        
        # 创建输出目录
        output_dir = Path(project.path) / "files" / "outputs"
        output_dir.mkdir(parents=True, exist_ok=True)
        
        # 生成文件名
        timestamp = int(time.time())
        filename = f"{filename_prefix}_{timestamp}.png"
        file_path = output_dir / filename
        
        # 下载图片
        async with httpx.AsyncClient(timeout=60.0) as client:
            if image_url.startswith('data:'):
                # Base64 编码的图片
                # 提取 base64 数据
                header, base64_data = image_url.split(',', 1)
                image_data = base64.b64decode(base64_data)
            else:
                # URL 图片
                response = await client.get(image_url)
                response.raise_for_status()
                image_data = response.content
            
            # 保存文件
            async with aiofiles.open(file_path, 'wb') as f:
                await f.write(image_data)
        
        # 返回项目内相对路径
        return f"{project_id}/files/outputs/{filename}"
    except Exception as e:
        print(f"保存图片失败: {e}")
        return None

router = APIRouter()

# 执行状态存储
execution_results: Dict[str, List[NodeExecutionResult]] = {}
execution_progress: Dict[str, Dict[str, Any]] = {}

# WebSocket连接管理
class ConnectionManager:
    """WebSocket连接管理器 - 管理执行进度推送"""
    def __init__(self):
        # execution_id -> Set[WebSocket]
        self.active_connections: Dict[str, Set[WebSocket]] = {}
    
    async def connect(self, websocket: WebSocket, execution_id: str):
        """建立WebSocket连接"""
        await websocket.accept()
        if execution_id not in self.active_connections:
            self.active_connections[execution_id] = set()
        self.active_connections[execution_id].add(websocket)
    
    def disconnect(self, websocket: WebSocket, execution_id: str):
        """断开WebSocket连接"""
        if execution_id in self.active_connections:
            self.active_connections[execution_id].discard(websocket)
            if not self.active_connections[execution_id]:
                del self.active_connections[execution_id]
    
    async def send_progress(self, execution_id: str, message: Dict[str, Any]):
        """发送进度消息到所有订阅者"""
        import logging
        logger = logging.getLogger(__name__)
        
        if execution_id not in self.active_connections:
            logger.warning(f"WebSocket: {execution_id} 没有活动的连接")
            return
        
        logger.info(f"WebSocket: 发送消息到 {execution_id}, 连接数: {len(self.active_connections[execution_id])}")
        
        disconnected = set()
        for websocket in self.active_connections[execution_id]:
            try:
                await websocket.send_json(message)
                logger.info(f"WebSocket: 消息已发送")
            except Exception as e:
                logger.error(f"WebSocket: 发送失败: {e}")
                disconnected.add(websocket)
        
        # 清理断开的连接
        for ws in disconnected:
            self.active_connections[execution_id].discard(ws)

manager = ConnectionManager()


class WorkflowSaveRequest(BaseModel):
    project_id: str
    workflow_id: str
    name: str
    nodes: List[NodeInstance]
    connections: List[Connection]


class WorkflowExecuteRequest(BaseModel):
    project_id: str
    workflow_id: str
    nodes: List[NodeInstance]
    connections: List[Connection]


class ExecuteNodeRequest(BaseModel):
    node: NodeInstance
    inputs: Dict[str, Any]


def get_workflow_path(project_id: str, workflow_id: str) -> Path:
    """获取工作流文件路径"""
    project = project_manager.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    return Path(project.path) / "workflows" / f"{workflow_id}.json"


@router.post("/save")
async def save_workflow(request: WorkflowSaveRequest):
    """保存工作流"""
    workflow_path = get_workflow_path(request.project_id, request.workflow_id)
    workflow_path.parent.mkdir(parents=True, exist_ok=True)
    
    workflow_data = {
        "id": request.workflow_id,
        "name": request.name,
        "nodes": [node.model_dump() for node in request.nodes],
        "connections": [conn.model_dump() for conn in request.connections]
    }
    
    # 原子写入
    temp_file = workflow_path.with_suffix('.tmp')
    with open(temp_file, 'w', encoding='utf-8') as f:
        json.dump(workflow_data, f, ensure_ascii=False, indent=2)
    temp_file.replace(workflow_path)
    
    return {"success": True, "message": "工作流已保存"}


@router.get("/load/{project_id}/{workflow_id}")
async def load_workflow(project_id: str, workflow_id: str):
    """加载工作流"""
    workflow_path = get_workflow_path(project_id, workflow_id)
    
    if not workflow_path.exists():
        raise HTTPException(status_code=404, detail="工作流不存在")
    
    with open(workflow_path, 'r', encoding='utf-8') as f:
        workflow_data = json.load(f)
    
    return workflow_data


@router.get("/list/{project_id}")
async def list_workflows(project_id: str):
    """列出项目中的所有工作流"""
    project = project_manager.get_project(project_id)
    if not project:
        raise HTTPException(status_code=404, detail="项目不存在")
    
    workflows_dir = Path(project.path) / "workflows"
    workflows = []
    
    if workflows_dir.exists():
        for wf_file in workflows_dir.glob("*.json"):
            try:
                with open(wf_file, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                    workflows.append({
                        "id": data.get("id", wf_file.stem),
                        "name": data.get("name", wf_file.stem)
                    })
            except:
                pass
    
    return workflows


async def broadcast_progress(
    execution_id: str,
    event_type: str,
    node_id: Optional[str] = None,
    node_name: Optional[str] = None,
    node_type: Optional[str] = None,
    status: Optional[str] = None,
    message: Optional[str] = None,
    outputs: Optional[Dict[str, Any]] = None,
    error: Optional[str] = None,
    progress: Optional[float] = None,
    total_nodes: int = 0,
    completed_nodes: int = 0
):
    """广播执行进度到所有WebSocket客户端"""
    message_data = {
        "event": event_type,
        "execution_id": execution_id,
        "timestamp": time.time(),
        "total_nodes": total_nodes,
        "completed_nodes": completed_nodes,
        "progress_percent": round((completed_nodes / total_nodes * 100) if total_nodes > 0 else 0, 1)
    }
    
    if node_id:
        message_data["node_id"] = node_id
    if node_name:
        message_data["node_name"] = node_name
    if node_type:
        message_data["node_type"] = node_type
    if status:
        message_data["status"] = status
    if message:
        message_data["message"] = message
    if outputs:
        message_data["outputs"] = outputs
    if error:
        message_data["error"] = error
    if progress is not None:
        message_data["progress"] = progress
    
    # 更新执行进度存储
    if execution_id not in execution_progress:
        execution_progress[execution_id] = {
            "events": [],
            "current_node": None,
            "status": "running"
        }
    
    execution_progress[execution_id]["events"].append(message_data)
    execution_progress[execution_id]["current_node"] = node_id
    
    # 广播到WebSocket
    await manager.send_progress(execution_id, message_data)


@router.post("/execute/node")
async def execute_single_node(request: ExecuteNodeRequest, project_id: Optional[str] = None) -> NodeExecutionResult:
    """执行单个节点"""
    start_time = time.time()
    node = request.node
    inputs = request.inputs
    
    try:
        if node.type == NodeType.TEXT:
            # 文本节点：直接返回配置的文本
            text = node.config.get("text", "")
            return NodeExecutionResult(
                node_id=node.id,
                success=True,
                outputs={"text_out": text},
                execution_time_ms=int((time.time() - start_time) * 1000)
            )

        elif node.type == NodeType.IMAGE:
            # 图片节点：返回配置的图片路径
            image_path = node.config.get("image_path", "")
            if not image_path:
                return NodeExecutionResult(
                    node_id=node.id,
                    success=False,
                    error="未选择图片",
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

            # 构建图片URL（通过files API访问）
            # 图片路径格式: {project_id}/files/{filename}
            image_url = f"/api/files/download/{image_path}"

            return NodeExecutionResult(
                node_id=node.id,
                success=True,
                outputs={
                    "image": image_url,
                    "path": image_path
                },
                execution_time_ms=int((time.time() - start_time) * 1000)
            )

        elif node.type == NodeType.AI_CHAT:
            # AI对话节点：调用API
            prompt = inputs.get("prompt", "")
            image = inputs.get("image")

            api_url = node.config.get("api_url", "https://api.openai.com/v1/chat/completions")
            api_key = node.config.get("api_key", "")
            model = node.config.get("model", "gpt-3.5-turbo")
            temperature = node.config.get("temperature", 0.7)
            max_tokens = node.config.get("max_tokens", 2000)

            # 自动补全 URL 路径
            if api_url.endswith('/v1'):
                api_url = f"{api_url}/chat/completions"
            elif not api_url.endswith('/chat/completions'):
                # 如果 URL 不以 /v1 或 /chat/completions 结尾，添加完整路径
                if '/v1' not in api_url:
                    api_url = f"{api_url}/v1/chat/completions"

            if not api_key:
                return NodeExecutionResult(
                    node_id=node.id,
                    success=False,
                    error="未配置API密钥",
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

            messages = [{"role": "user", "content": prompt}]

            # 如果提供了图片，转换为base64格式
            if image:
                image_url = image
                # 如果是本地文件路径，读取并转换为base64
                if not image.startswith(('http://', 'https://', 'data:')):
                    # 处理两种路径格式:
                    # 1. /api/files/download/{project_id}/files/{filename}
                    # 2. {project_id}/files/{filename}
                    clean_path = image.replace("..", "").strip("/\\")
                    path_parts = clean_path.split("/")
                    
                    # 移除 /api/files/download/ 前缀（如果存在）
                    if len(path_parts) >= 4 and path_parts[0] == "api" and path_parts[1] == "files" and path_parts[2] == "download":
                        path_parts = path_parts[3:]
                    
                    # 解析路径: {project_id}/files/{filename}
                    if len(path_parts) >= 3 and path_parts[1] == "files":
                        project_id = path_parts[0]
                        filename = "/".join(path_parts[2:])
                        project = project_manager.get_project(project_id)
                        if project:
                            file_path = Path(project.path) / "files" / filename
                            if file_path.exists() and file_path.is_file():
                                # 异步读取文件并转换为base64
                                ext = file_path.suffix.lower().lstrip('.')
                                if ext in ['jpg', 'jpeg']:
                                    mime_type = 'image/jpeg'
                                elif ext == 'png':
                                    mime_type = 'image/png'
                                elif ext == 'gif':
                                    mime_type = 'image/gif'
                                elif ext == 'webp':
                                    mime_type = 'image/webp'
                                else:
                                    mime_type = 'image/png'
                                # 异步读取文件
                                async with aiofiles.open(file_path, "rb") as f:
                                    image_data = await f.read()
                                # 构建base64 URL
                                base64_data = base64.b64encode(image_data).decode('utf-8')
                                image_url = f"data:{mime_type};base64,{base64_data}"

                messages = [{
                    "role": "user",
                    "content": [
                        {"type": "text", "text": prompt},
                        {"type": "image_url", "image_url": {"url": image_url}}
                    ]
                }]
            
            payload = {
                "model": model,
                "messages": messages,
                "temperature": temperature,
                "max_tokens": max_tokens
            }
            
            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(
                    api_url,
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json"
                    },
                    json=payload
                )
                response.raise_for_status()
                result = response.json()
                
                ai_response = result["choices"][0]["message"]["content"]
                
                return NodeExecutionResult(
                    node_id=node.id,
                    success=True,
                    outputs={"response": ai_response},
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )
        
        elif node.type == NodeType.AI_IMAGE:
            # AI生图节点：调用图片生成API
            prompt = inputs.get("prompt", "")
            negative_prompt = inputs.get("negative_prompt", "")

            api_url = node.config.get("api_url", "https://api.openai.com/v1/images/generations")
            api_key = node.config.get("api_key", "")
            model = node.config.get("model", "dall-e-3")
            size = node.config.get("size", "1024x1024")
            quality = node.config.get("quality", "standard")
            n = node.config.get("n", 1)

            # 自动补全 URL 路径
            if api_url.endswith('/v1'):
                api_url = f"{api_url}/images/generations"
            elif not api_url.endswith('/images/generations'):
                if '/v1' not in api_url:
                    api_url = f"{api_url}/v1/images/generations"

            if not api_key:
                return NodeExecutionResult(
                    node_id=node.id,
                    success=False,
                    error="未配置API密钥",
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

            if not prompt:
                return NodeExecutionResult(
                    node_id=node.id,
                    success=False,
                    error="提示词不能为空",
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

            # 合并反向提示词
            full_prompt = prompt
            if negative_prompt:
                full_prompt = f"{prompt}\n\nNegative prompt: {negative_prompt}"

            payload = {
                "model": model,
                "prompt": full_prompt,
                "size": size,
                "quality": quality,
                "n": n
            }

            async with httpx.AsyncClient(timeout=120.0) as client:
                response = await client.post(
                    api_url,
                    headers={
                        "Authorization": f"Bearer {api_key}",
                        "Content-Type": "application/json"
                    },
                    json=payload
                )
                response.raise_for_status()
                result = response.json()

                # 提取图片URL
                image_url = result["data"][0]["url"]
                
                # 保存图片到项目目录
                saved_path = None
                if project_id:
                    saved_path = await save_image_to_project(image_url, project_id, f"ai_image_{node.id[:8]}")
                
                # 构建输出
                outputs = {
                    "image": image_url,
                    "url": image_url
                }
                if saved_path:
                    outputs["saved_path"] = saved_path
                    outputs["download_url"] = f"/api/files/download/{saved_path}"

                return NodeExecutionResult(
                    node_id=node.id,
                    success=True,
                    outputs=outputs,
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

        elif node.type == NodeType.GEMINI_IMAGE:
            # Gemini生图节点：调用Gemini API
            prompt = inputs.get("prompt", "")

            api_url = node.config.get("api_url", "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent")
            api_key = node.config.get("api_key", "")
            model = node.config.get("model", "gemini-2.0-flash-exp-image-generation")

            if not api_key:
                return NodeExecutionResult(
                    node_id=node.id,
                    success=False,
                    error="未配置API密钥",
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

            if not prompt:
                return NodeExecutionResult(
                    node_id=node.id,
                    success=False,
                    error="提示词不能为空",
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

            # Gemini API 请求格式
            payload = {
                "contents": [{
                    "parts": [{"text": prompt}]
                }],
                "generationConfig": {
                    "responseModalities": ["Text", "Image"]
                }
            }

            async with httpx.AsyncClient(timeout=120.0) as client:
                response = await client.post(
                    f"{api_url}?key={api_key}",
                    headers={"Content-Type": "application/json"},
                    json=payload
                )
                response.raise_for_status()
                result = response.json()

                # 解析Gemini响应
                text_output = ""
                image_data = None

                if "candidates" in result and len(result["candidates"]) > 0:
                    candidate = result["candidates"][0]
                    if "content" in candidate and "parts" in candidate["content"]:
                        for part in candidate["content"]["parts"]:
                            if "text" in part:
                                text_output += part["text"]
                            elif "inlineData" in part:
                                image_data = part["inlineData"].get("data")

                outputs = {"text": text_output}
                if image_data:
                    # 返回base64图片数据
                    mime_type = part["inlineData"].get("mimeType", "image/png")
                    base64_image = f"data:{mime_type};base64,{image_data}"
                    outputs["image"] = base64_image
                    
                    # 保存图片到项目目录
                    if project_id:
                        saved_path = await save_image_to_project(base64_image, project_id, f"gemini_image_{node.id[:8]}")
                        if saved_path:
                            outputs["saved_path"] = saved_path
                            outputs["download_url"] = f"/api/files/download/{saved_path}"

                return NodeExecutionResult(
                    node_id=node.id,
                    success=True,
                    outputs=outputs,
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

        elif node.type == NodeType.STRING_JOIN:
            # 字符串拼接节点
            str1 = inputs.get("str1", "")
            str2 = inputs.get("str2", "")
            separator = node.config.get("separator", "")

            result = f"{str1}{separator}{str2}"

            return NodeExecutionResult(
                node_id=node.id,
                success=True,
                outputs={"result": result},
                execution_time_ms=int((time.time() - start_time) * 1000)
            )

        elif node.type == NodeType.PROMPT_TEMPLATE:
            # 预设提示词节点
            template = node.config.get("template", "")

            return NodeExecutionResult(
                node_id=node.id,
                success=True,
                outputs={"text": template},
                execution_time_ms=int((time.time() - start_time) * 1000)
            )

        elif node.type == NodeType.GRSAI_IMAGE:
            # Grsai生图节点：调用Grsai API
            prompt = inputs.get("prompt", "")
            reference_image = inputs.get("reference_image", "")

            api_url = node.config.get("api_url", "https://grsai.dakka.com.cn/v1/draw/nano-banana")
            api_key = node.config.get("api_key", "")
            model = node.config.get("model", "nano-banana-fast")
            aspect_ratio = node.config.get("aspect_ratio", "auto")
            image_size = node.config.get("image_size", "1K")
            use_webhook = node.config.get("use_webhook", False)
            shut_progress = node.config.get("shut_progress", False)

            if not api_key:
                return NodeExecutionResult(
                    node_id=node.id,
                    success=False,
                    error="未配置API密钥",
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

            if not prompt:
                return NodeExecutionResult(
                    node_id=node.id,
                    success=False,
                    error="提示词不能为空",
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

            # Grsai API 请求格式
            payload = {
                "model": model,
                "prompt": prompt,
                "aspectRatio": aspect_ratio,
                "imageSize": image_size,
                "shutProgress": shut_progress
            }

            # 添加参考图
            if reference_image:
                payload["urls"] = [reference_image]

            # 添加webhook配置
            if use_webhook:
                payload["webHook"] = "-1"  # 使用轮询方式获取结果

            async with httpx.AsyncClient(timeout=300.0) as client:
                response = await client.post(
                    api_url,
                    headers={
                        "Content-Type": "application/json",
                        "Authorization": f"Bearer {api_key}"
                    },
                    json=payload
                )
                response.raise_for_status()
                result = response.json()

                # 处理流式响应或轮询响应
                if "id" in result:
                    # 需要轮询获取结果
                    task_id = result["id"]
                    max_retries = 60  # 最多轮询60次
                    retry_delay = 2  # 每次间隔2秒

                    for _ in range(max_retries):
                        await asyncio.sleep(retry_delay)

                        poll_response = await client.post(
                            f"{api_url.replace('/nano-banana', '/result')}",
                            headers={
                                "Content-Type": "application/json",
                                "Authorization": f"Bearer {api_key}"
                            },
                            json={"id": task_id}
                        )
                        poll_response.raise_for_status()
                        poll_result = poll_response.json()

                        if poll_result.get("code") == 0 and "data" in poll_result:
                            task_data = poll_result["data"]
                            status = task_data.get("status", "")

                            if status == "succeeded":
                                results_list = task_data.get("results", [])
                                if results_list:
                                    image_url = results_list[0].get("url", "")
                                    content = results_list[0].get("content", "")
                                    
                                    # 保存图片到项目目录
                                    outputs = {
                                        "image": image_url,
                                        "text": content
                                    }
                                    if project_id and image_url:
                                        saved_path = await save_image_to_project(image_url, project_id, f"grsai_image_{node.id[:8]}")
                                        if saved_path:
                                            outputs["saved_path"] = saved_path
                                            outputs["download_url"] = f"/api/files/download/{saved_path}"
                                    
                                    return NodeExecutionResult(
                                        node_id=node.id,
                                        success=True,
                                        outputs=outputs,
                                        execution_time_ms=int((time.time() - start_time) * 1000)
                                    )
                                else:
                                    return NodeExecutionResult(
                                        node_id=node.id,
                                        success=False,
                                        error="生成成功但未返回图片",
                                        execution_time_ms=int((time.time() - start_time) * 1000)
                                    )
                            elif status == "failed":
                                failure_reason = task_data.get("failure_reason", "")
                                error_msg = task_data.get("error", "")
                                return NodeExecutionResult(
                                    node_id=node.id,
                                    success=False,
                                    error=f"生成失败: {failure_reason} - {error_msg}",
                                    execution_time_ms=int((time.time() - start_time) * 1000)
                                )

                    # 超时
                    return NodeExecutionResult(
                        node_id=node.id,
                        success=False,
                        error="生成超时，请稍后查看结果",
                        execution_time_ms=int((time.time() - start_time) * 1000)
                    )
                else:
                    # 直接返回结果（非流式）
                    status = result.get("status", "")
                    if status == "succeeded":
                        results_list = result.get("results", [])
                        if results_list:
                            image_url = results_list[0].get("url", "")
                            content = results_list[0].get("content", "")
                            
                            # 保存图片到项目目录
                            outputs = {
                                "image": image_url,
                                "text": content
                            }
                            if project_id and image_url:
                                saved_path = await save_image_to_project(image_url, project_id, f"grsai_image_{node.id[:8]}")
                                if saved_path:
                                    outputs["saved_path"] = saved_path
                                    outputs["download_url"] = f"/api/files/download/{saved_path}"
                            
                            return NodeExecutionResult(
                                node_id=node.id,
                                success=True,
                                outputs=outputs,
                                execution_time_ms=int((time.time() - start_time) * 1000)
                            )

                return NodeExecutionResult(
                    node_id=node.id,
                    success=False,
                    error=f"未知响应格式: {result}",
                    execution_time_ms=int((time.time() - start_time) * 1000)
                )

        elif node.type == NodeType.OUTPUT:
            # 输出节点：直接传递输入
            return NodeExecutionResult(
                node_id=node.id,
                success=True,
                outputs={"display": inputs.get("input", "")},
                execution_time_ms=int((time.time() - start_time) * 1000)
            )

        else:
            return NodeExecutionResult(
                node_id=node.id,
                success=False,
                error=f"未知节点类型: {node.type}",
                execution_time_ms=int((time.time() - start_time) * 1000)
            )
    
    except httpx.HTTPStatusError as e:
        # 获取API返回的详细错误信息
        error_detail = str(e)
        try:
            error_json = e.response.json()
            if 'error' in error_json:
                if isinstance(error_json['error'], dict):
                    error_detail = error_json['error'].get('message', str(e))
                else:
                    error_detail = str(error_json['error'])
            elif 'message' in error_json:
                error_detail = error_json['message']
        except:
            error_detail = e.response.text or str(e)
        
        return NodeExecutionResult(
            node_id=node.id,
            success=False,
            error=f"API错误 ({e.response.status_code}): {error_detail}",
            execution_time_ms=int((time.time() - start_time) * 1000)
        )
    except httpx.HTTPError as e:
        return NodeExecutionResult(
            node_id=node.id,
            success=False,
            error=f"API请求失败: {str(e)}",
            execution_time_ms=int((time.time() - start_time) * 1000)
        )
    except Exception as e:
        return NodeExecutionResult(
            node_id=node.id,
            success=False,
            error=f"执行错误: {str(e)}",
            execution_time_ms=int((time.time() - start_time) * 1000)
        )


@router.post("/execute")
async def execute_workflow(request: WorkflowExecuteRequest) -> Dict[str, Any]:
    """执行完整工作流 - 拓扑排序执行，返回execution_id用于WebSocket订阅"""
    import logging
    logger = logging.getLogger(__name__)
    execution_id = str(uuid.uuid4())
    logger.info(f"收到执行请求: {execution_id}, 节点数: {len(request.nodes)}, 连接数: {len(request.connections)}")
    
    # 初始化执行进度
    execution_progress[execution_id] = {
        "events": [],
        "current_node": None,
        "status": "running",
        "started_at": time.time(),
        "total_nodes": len(request.nodes),
        "completed_nodes": 0
    }
    
    # 启动后台执行任务
    task = asyncio.create_task(_execute_workflow_async(execution_id, request))
    logger.info(f"工作流任务已创建: {execution_id}, task: {task}")
    
    return {
        "execution_id": execution_id,
        "status": "started",
        "message": "工作流已开始执行，请通过WebSocket订阅进度"
    }


async def _execute_workflow_async(execution_id: str, request: WorkflowExecuteRequest):
    """异步执行工作流并广播进度"""
    import logging
    import asyncio
    logger = logging.getLogger(__name__)
    logger.info(f"开始执行工作流: {execution_id}, 节点数: {len(request.nodes)}")
    
    # 等待WebSocket连接建立（最多等待5秒）
    wait_count = 0
    while execution_id not in manager.active_connections and wait_count < 50:
        await asyncio.sleep(0.1)
        wait_count += 1
    
    if execution_id in manager.active_connections:
        logger.info(f"WebSocket连接已建立: {execution_id}")
    else:
        logger.warning(f"WebSocket连接超时: {execution_id}")
    
    results: List[NodeExecutionResult] = []
    node_map = {n.id: n for n in request.nodes}
    total_nodes = len(request.nodes)
    
    # 构建连接映射
    incoming_connections: Dict[str, List[tuple]] = {n.id: [] for n in request.nodes}
    for conn in request.connections:
        if conn.target_node in incoming_connections:
            incoming_connections[conn.target_node].append(
                (conn.source_node, conn.source_port, conn.target_port)
            )
    
    # 计算入度用于拓扑排序
    in_degree = {n.id: 0 for n in request.nodes}
    for conn in request.connections:
        if conn.target_node in in_degree:
            in_degree[conn.target_node] += 1
    
    # 找到所有入度为0的节点
    queue = [n_id for n_id, deg in in_degree.items() if deg == 0]
    executed = set()
    node_outputs: Dict[str, Dict[str, Any]] = {}
    completed_count = 0
    
    # 广播开始事件
    await broadcast_progress(
        execution_id,
        "workflow_started",
        total_nodes=total_nodes,
        completed_nodes=0,
        message="工作流开始执行"
    )
    
    logger.info(f"工作流 {execution_id}: 开始执行循环，初始队列: {queue}")
    
    while queue:
        current_id = queue.pop(0)
        if current_id in executed:
            continue
        
        node = node_map.get(current_id)
        if not node:
            logger.warning(f"工作流 {execution_id}: 节点 {current_id} 不存在")
            continue
        
        node_def = NODE_DEFINITIONS.get(node.type)
        node_name = node_def.name if node_def else node.type
        logger.info(f"工作流 {execution_id}: 执行节点 {node_name} ({node.type})")
        
        # 广播节点开始执行
        await broadcast_progress(
            execution_id,
            "node_started",
            node_id=node.id,
            node_name=node_name,
            node_type=node.type,
            status="running",
            total_nodes=total_nodes,
            completed_nodes=completed_count,
            message=f"开始执行节点: {node_name}"
        )
        
        # 收集输入
        inputs = {}
        for src_id, src_port, tgt_port in incoming_connections.get(current_id, []):
            if src_id in node_outputs and src_port in node_outputs[src_id]:
                inputs[tgt_port] = node_outputs[src_id][src_port]
        
        # 执行节点
        result = await execute_single_node(
            ExecuteNodeRequest(node=node, inputs=inputs),
            project_id=request.project_id
        )
        results.append(result)
        
        completed_count += 1
        
        if result.success:
            node_outputs[current_id] = result.outputs
            executed.add(current_id)
            
            # 广播节点完成
            await broadcast_progress(
                execution_id,
                "node_completed",
                node_id=node.id,
                node_name=node_name,
                node_type=node.type,
                status="success",
                total_nodes=total_nodes,
                completed_nodes=completed_count,
                outputs=result.outputs,
                message=f"节点执行成功: {node_name} ({result.execution_time_ms}ms)"
            )
            
            # 找到下游节点
            for conn in request.connections:
                if conn.source_node == current_id:
                    in_degree[conn.target_node] -= 1
                    if in_degree[conn.target_node] == 0:
                        queue.append(conn.target_node)
        else:
            # 广播节点失败
            await broadcast_progress(
                execution_id,
                "node_failed",
                node_id=node.id,
                node_name=node_name,
                node_type=node.type,
                status="error",
                total_nodes=total_nodes,
                completed_nodes=completed_count,
                error=result.error,
                message=f"节点执行失败: {node_name} - {result.error}"
            )
            
            # 执行失败，停止工作流
            break
    
    # 广播完成事件
    execution_progress[execution_id]["status"] = "completed"
    execution_progress[execution_id]["completed_nodes"] = completed_count
    
    await broadcast_progress(
        execution_id,
        "workflow_completed",
        total_nodes=total_nodes,
        completed_nodes=completed_count,
        status="success" if completed_count == total_nodes else "partial",
        message=f"工作流执行完成 ({completed_count}/{total_nodes})"
    )
    
    # 保存执行结果
    execution_results[execution_id] = results


@router.websocket("/ws/progress/{execution_id}")
async def websocket_progress(websocket: WebSocket, execution_id: str):
    """WebSocket端点 - 实时接收执行进度"""
    import logging
    logger = logging.getLogger(__name__)
    logger.info(f"WebSocket: 新连接 - {execution_id}")
    await manager.connect(websocket, execution_id)
    logger.info(f"WebSocket: 连接已建立 - {execution_id}")
    
    # 发送历史事件
    if execution_id in execution_progress:
        progress = execution_progress[execution_id]
        for event in progress.get("events", []):
            try:
                await websocket.send_json(event)
            except:
                break
    
    try:
        while True:
            # 保持连接，接收客户端消息（如取消执行）
            data = await websocket.receive_json()
            
            if data.get("action") == "cancel":
                # 处理取消执行请求
                if execution_id in execution_progress:
                    execution_progress[execution_id]["status"] = "cancelled"
                await broadcast_progress(
                    execution_id,
                    "workflow_cancelled",
                    message="工作流已被取消"
                )
                break
                
    except WebSocketDisconnect:
        manager.disconnect(websocket, execution_id)


@router.get("/results/{execution_id}")
async def get_execution_results(execution_id: str):
    """获取执行结果"""
    if execution_id not in execution_results:
        raise HTTPException(status_code=404, detail="执行记录不存在")
    return execution_results[execution_id]


@router.get("/progress/{execution_id}")
async def get_execution_progress(execution_id: str):
    """获取执行进度（HTTP轮询方式）"""
    if execution_id not in execution_progress:
        raise HTTPException(status_code=404, detail="执行记录不存在")
    return execution_progress[execution_id]
