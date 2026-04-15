"""
节点数据模型 - Pydantic验证
"""

from enum import Enum
from typing import Any, Dict, List, Optional, Union
from pydantic import BaseModel, Field


class PortType(str, Enum):
    """端口数据类型"""
    STRING = "string"
    NUMBER = "number"
    BOOLEAN = "boolean"
    IMAGE = "image"
    ANY = "any"


class NodePort(BaseModel):
    """节点端口定义"""
    id: str
    name: str
    type: PortType
    required: bool = True
    default: Optional[Any] = None


class NodeType(str, Enum):
    """节点类型枚举"""
    TEXT = "text"
    IMAGE = "image"
    AI_CHAT = "ai_chat"
    AI_IMAGE = "ai_image"
    GEMINI_IMAGE = "gemini_image"
    GRSAI_IMAGE = "grsai_image"
    STRING_JOIN = "string_join"
    PROMPT_TEMPLATE = "prompt_template"
    OUTPUT = "output"


class NodeDefinition(BaseModel):
    """节点定义 - 描述节点元数据"""
    type: NodeType
    name: str
    description: str
    category: str
    inputs: List[NodePort] = []
    outputs: List[NodePort] = []
    config_schema: Dict[str, Any] = {}


class NodeInstance(BaseModel):
    """节点实例 - 工作流中的具体节点"""
    id: str
    type: NodeType
    position: Dict[str, float] = Field(default_factory=lambda: {"x": 0, "y": 0})
    config: Dict[str, Any] = Field(default_factory=dict)


class Connection(BaseModel):
    """节点连接"""
    id: str
    source_node: str
    source_port: str
    target_node: str
    target_port: str


class Workflow(BaseModel):
    """工作流定义"""
    id: str
    name: str
    nodes: List[NodeInstance] = []
    connections: List[Connection] = []


class NodeExecutionResult(BaseModel):
    """节点执行结果"""
    node_id: str
    success: bool
    outputs: Dict[str, Any] = Field(default_factory=dict)
    error: Optional[str] = None
    execution_time_ms: int = 0


# 预定义节点类型
NODE_DEFINITIONS: Dict[NodeType, NodeDefinition] = {
    NodeType.TEXT: NodeDefinition(
        type=NodeType.TEXT,
        name="文本节点",
        description="输入并输出文本内容",
        category="基础",
        inputs=[],
        outputs=[
            NodePort(id="text_out", name="文本", type=PortType.STRING)
        ],
        config_schema={
            "text": {
                "type": "string",
                "title": "文本内容",
                "default": "",
                "multiline": True
            }
        }
    ),
    NodeType.IMAGE: NodeDefinition(
        type=NodeType.IMAGE,
        name="图片节点",
        description="上传并输出图片",
        category="基础",
        inputs=[],
        outputs=[
            NodePort(id="image", name="图片", type=PortType.IMAGE),
            NodePort(id="path", name="文件路径", type=PortType.STRING)
        ],
        config_schema={
            "image_path": {
                "type": "string",
                "title": "图片路径",
                "default": ""
            }
        }
    ),
    NodeType.AI_CHAT: NodeDefinition(
        type=NodeType.AI_CHAT,
        name="AI对话",
        description="调用AI API进行对话",
        category="AI",
        inputs=[
            NodePort(id="prompt", name="提示词", type=PortType.STRING, required=True),
            NodePort(id="image", name="图片", type=PortType.IMAGE, required=False)
        ],
        outputs=[
            NodePort(id="response", name="回复", type=PortType.STRING)
        ],
        config_schema={
            "api_url": {
                "type": "string",
                "title": "API地址",
                "default": "https://api.openai.com/v1/chat/completions"
            },
            "api_key": {
                "type": "string",
                "title": "API密钥",
                "default": "",
                "password": True
            },
            "model": {
                "type": "string",
                "title": "模型",
                "default": "gpt-3.5-turbo"
            },
            "temperature": {
                "type": "number",
                "title": "温度",
                "default": 0.7,
                "min": 0,
                "max": 2
            },
            "max_tokens": {
                "type": "number",
                "title": "最大Token数",
                "default": 2000,
                "min": 1,
                "max": 8000
            }
        }
    ),
    NodeType.AI_IMAGE: NodeDefinition(
        type=NodeType.AI_IMAGE,
        name="AI生图",
        description="调用AI API生成图片",
        category="AI",
        inputs=[
            NodePort(id="prompt", name="提示词", type=PortType.STRING, required=True),
            NodePort(id="negative_prompt", name="反向提示词", type=PortType.STRING, required=False)
        ],
        outputs=[
            NodePort(id="image", name="图片", type=PortType.IMAGE),
            NodePort(id="url", name="图片URL", type=PortType.STRING)
        ],
        config_schema={
            "api_url": {
                "type": "string",
                "title": "API地址",
                "default": "https://api.openai.com/v1/images/generations"
            },
            "api_key": {
                "type": "string",
                "title": "API密钥",
                "default": "",
                "password": True
            },
            "model": {
                "type": "string",
                "title": "模型",
                "default": "dall-e-3"
            },
            "size": {
                "type": "string",
                "title": "图片尺寸",
                "default": "1024x1024",
                "enum": ["1024x1024", "1024x1792", "1792x1024", "512x512", "256x256"]
            },
            "quality": {
                "type": "string",
                "title": "图片质量",
                "default": "standard",
                "enum": ["standard", "hd"]
            },
            "n": {
                "type": "number",
                "title": "生成数量",
                "default": 1,
                "min": 1,
                "max": 4
            }
        }
    ),
    NodeType.GEMINI_IMAGE: NodeDefinition(
        type=NodeType.GEMINI_IMAGE,
        name="Gemini生图",
        description="调用Gemini API生成图片",
        category="AI",
        inputs=[
            NodePort(id="prompt", name="提示词", type=PortType.STRING, required=True)
        ],
        outputs=[
            NodePort(id="image", name="图片", type=PortType.IMAGE),
            NodePort(id="text", name="文本", type=PortType.STRING)
        ],
        config_schema={
            "api_url": {
                "type": "string",
                "title": "API地址",
                "default": "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp-image-generation:generateContent"
            },
            "api_key": {
                "type": "string",
                "title": "API密钥",
                "default": "",
                "password": True
            },
            "model": {
                "type": "string",
                "title": "模型",
                "default": "gemini-2.0-flash-exp-image-generation"
            }
        }
    ),
    NodeType.STRING_JOIN: NodeDefinition(
        type=NodeType.STRING_JOIN,
        name="字符串拼接",
        description="按顺序拼接两个字符串",
        category="基础",
        inputs=[
            NodePort(id="str1", name="字符串1", type=PortType.STRING, required=True),
            NodePort(id="str2", name="字符串2", type=PortType.STRING, required=True)
        ],
        outputs=[
            NodePort(id="result", name="结果", type=PortType.STRING)
        ],
        config_schema={
            "separator": {
                "type": "string",
                "title": "分隔符",
                "default": ""
            }
        }
    ),
    NodeType.PROMPT_TEMPLATE: NodeDefinition(
        type=NodeType.PROMPT_TEMPLATE,
        name="预设提示词",
        description="预设的提示词模板",
        category="基础",
        inputs=[],
        outputs=[
            NodePort(id="text", name="文本", type=PortType.STRING)
        ],
        config_schema={
            "template": {
                "type": "string",
                "title": "提示词模板",
                "default": "",
                "multiline": True
            }
        }
    ),
    NodeType.GRSAI_IMAGE: NodeDefinition(
        type=NodeType.GRSAI_IMAGE,
        name="Grsai生图",
        description="调用Grsai API生成图片",
        category="AI",
        inputs=[
            NodePort(id="prompt", name="提示词", type=PortType.STRING, required=True),
            NodePort(id="reference_image", name="参考图URL", type=PortType.STRING, required=False)
        ],
        outputs=[
            NodePort(id="image", name="图片", type=PortType.IMAGE),
            NodePort(id="text", name="文本", type=PortType.STRING)
        ],
        config_schema={
            "api_url": {
                "type": "string",
                "title": "API地址",
                "default": "https://grsai.dakka.com.cn/v1/draw/nano-banana"
            },
            "api_key": {
                "type": "string",
                "title": "API密钥",
                "default": "",
                "password": True
            },
            "model": {
                "type": "string",
                "title": "模型",
                "default": "nano-banana-fast",
                "enum": [
                    "nano-banana-2",
                    "nano-banana-2-cl",
                    "nano-banana-2-4k-cl",
                    "nano-banana-fast",
                    "nano-banana",
                    "nano-banana-pro",
                    "nano-banana-pro-vt",
                    "nano-banana-pro-cl",
                    "nano-banana-pro-vip",
                    "nano-banana-pro-4k-vip"
                ]
            },
            "aspect_ratio": {
                "type": "string",
                "title": "图片比例",
                "default": "auto",
                "enum": ["auto", "1:1", "16:9", "9:16", "4:3", "3:4", "3:2", "2:3", "5:4", "4:5", "21:9"]
            },
            "image_size": {
                "type": "string",
                "title": "图片尺寸",
                "default": "1K",
                "enum": ["1K", "2K", "4K"]
            },
            "use_webhook": {
                "type": "boolean",
                "title": "使用Webhook回调",
                "default": False
            },
            "shut_progress": {
                "type": "boolean",
                "title": "关闭进度回复",
                "default": False
            }
        }
    ),
    NodeType.OUTPUT: NodeDefinition(
        type=NodeType.OUTPUT,
        name="输出节点",
        description="显示输入的内容",
        category="基础",
        inputs=[
            NodePort(id="input", name="输入", type=PortType.ANY, required=False)
        ],
        outputs=[],
        config_schema={}
    )
}
