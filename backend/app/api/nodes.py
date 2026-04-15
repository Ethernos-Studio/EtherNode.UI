"""
节点API路由
"""

from typing import Dict, List
from fastapi import APIRouter, HTTPException

from app.models.nodes import NodeDefinition, NodeType, NODE_DEFINITIONS

router = APIRouter()


@router.get("/definitions", response_model=List[NodeDefinition])
async def get_node_definitions() -> List[NodeDefinition]:
    """获取所有节点定义"""
    return list(NODE_DEFINITIONS.values())


@router.get("/definitions/{node_type}", response_model=NodeDefinition)
async def get_node_definition(node_type: NodeType) -> NodeDefinition:
    """获取特定节点定义"""
    if node_type not in NODE_DEFINITIONS:
        raise HTTPException(status_code=404, detail=f"节点类型 {node_type} 不存在")
    return NODE_DEFINITIONS[node_type]


@router.get("/types", response_model=List[str])
async def get_node_types() -> List[str]:
    """获取所有节点类型"""
    return [t.value for t in NodeType]
