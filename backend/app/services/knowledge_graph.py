from typing import List, Dict, Optional, Any, Set
from sqlalchemy.orm import Session
from collections import defaultdict

from app.models.knowledge_point import KnowledgePoint

class KnowledgeGraph:
    def __init__(self, db: Session):
        self.db = db
        self.graph: Dict[str, List[str]] = {}
        self.reverse_graph: Dict[str, List[str]] = {}
        self.node_info: Dict[str, Dict[str, Any]] = {}
        self.build_graph()
    
    def build_graph(self):
        points = self.db.query(KnowledgePoint).all()
        
        title_to_id = {kp.title: kp.id for kp in points}
        
        for kp in points:
            self.node_info[kp.id] = {
                "id": kp.id,
                "title": kp.title,
                "description": kp.description,
                "grade_level": kp.grade_level,
                "difficulty": kp.difficulty,
                "topic_layer": kp.topic_layer,
                "subject_area": kp.subject_area,
                "content_type": kp.content_type,
            }
            self.graph[kp.id] = []
            self.reverse_graph[kp.id] = []
        
        for kp in points:
            if kp.prerequisites:
                for prereq_title in kp.prerequisites:
                    prereq_id = title_to_id.get(prereq_title)
                    if prereq_id and prereq_id != kp.id:
                        self.graph[prereq_id].append(kp.id)
                        self.reverse_graph[kp.id].append(prereq_id)
    
    def get_node_info(self, node_id: str) -> Optional[Dict[str, Any]]:
        return self.node_info.get(node_id)
    
    def get_children(self, node_id: str) -> List[str]:
        return self.graph.get(node_id, [])
    
    def get_parents(self, node_id: str) -> List[str]:
        return self.reverse_graph.get(node_id, [])
    
    def topological_sort(self) -> List[str]:
        in_degree = {node: len(self.reverse_graph[node]) for node in self.node_info}
        queue = [node for node in in_degree if in_degree[node] == 0]
        result = []
        
        while queue:
            node = queue.pop(0)
            result.append(node)
            
            for child in self.graph[node]:
                in_degree[child] -= 1
                if in_degree[child] == 0:
                    queue.append(child)
        
        if len(result) != len(self.node_info):
            raise ValueError("Graph contains cycles")
        
        return result
    
    def topological_sort_by_grade(self, grade_level: str) -> List[str]:
        valid_nodes = [
            node_id for node_id, info in self.node_info.items()
            if info["grade_level"] == grade_level or self.is_accessible_for_grade(node_id, grade_level)
        ]
        
        sub_graph = {node: self.graph[node] for node in valid_nodes}
        sub_reverse = {node: self.reverse_graph[node] for node in valid_nodes}
        
        in_degree = {node: len([p for p in sub_reverse[node] if p in valid_nodes]) for node in valid_nodes}
        queue = [node for node in in_degree if in_degree[node] == 0]
        result = []
        
        while queue:
            node = queue.pop(0)
            result.append(node)
            
            for child in sub_graph[node]:
                if child in valid_nodes:
                    in_degree[child] -= 1
                    if in_degree[child] == 0:
                        queue.append(child)
        
        return result
    
    def is_accessible_for_grade(self, node_id: str, grade_level: str) -> bool:
        grade_order = ["primary_low", "primary_high", "middle_school", "high_school"]
        node_grade = self.node_info[node_id]["grade_level"]
        
        return grade_order.index(node_grade) <= grade_order.index(grade_level)
    
    def get_path(self, start_id: str, end_id: str) -> Optional[List[str]]:
        if start_id == end_id:
            return [start_id]
        
        visited = {start_id}
        queue = [(start_id, [start_id])]
        
        while queue:
            node, path = queue.pop(0)
            
            for child in self.graph[node]:
                if child == end_id:
                    return path + [child]
                if child not in visited:
                    visited.add(child)
                    queue.append((child, path + [child]))
        
        return None
    
    def get_all_paths(self, start_id: str) -> List[List[str]]:
        all_paths = []
        queue = [(start_id, [start_id])]
        
        while queue:
            node, path = queue.pop(0)
            children = self.graph[node]
            
            if not children:
                all_paths.append(path)
                continue
            
            for child in children:
                if child not in path:
                    queue.append((child, path + [child]))
        
        return all_paths
    
    def get_next_nodes(self, completed_nodes: Set[str]) -> List[str]:
        next_nodes = []
        
        for node_id in self.node_info:
            if node_id in completed_nodes:
                continue
            
            parents = self.reverse_graph[node_id]
            if all(parent in completed_nodes for parent in parents):
                next_nodes.append(node_id)
        
        return next_nodes
    
    def get_prerequisites(self, node_id: str) -> List[str]:
        return self.reverse_graph.get(node_id, [])
    
    def get_descendants(self, node_id: str) -> List[str]:
        descendants = []
        visited = set()
        stack = [node_id]
        
        while stack:
            node = stack.pop()
            if node in visited:
                continue
            visited.add(node)
            
            for child in self.graph[node]:
                if child not in visited:
                    descendants.append(child)
                    stack.append(child)
        
        return descendants
    
    def calculate_depth(self, node_id: str) -> int:
        parents = self.reverse_graph.get(node_id, [])
        if not parents:
            return 0
        
        return max(self.calculate_depth(parent) for parent in parents) + 1
    
    def get_nodes_by_layer(self, topic_layer: int) -> List[str]:
        return [
            node_id for node_id, info in self.node_info.items()
            if info["topic_layer"] == topic_layer
        ]
    
    def get_nodes_by_subject(self, subject_area: str) -> List[str]:
        return [
            node_id for node_id, info in self.node_info.items()
            if info["subject_area"] == subject_area
        ]
    
    def get_graph_structure(self, grade_level: Optional[str] = None) -> Dict[str, Any]:
        if grade_level:
            nodes = {
                node_id: info for node_id, info in self.node_info.items()
                if self.is_accessible_for_grade(node_id, grade_level)
            }
            edges = []
            for node_id in nodes:
                for child in self.graph[node_id]:
                    if child in nodes:
                        edges.append({"source": node_id, "target": child})
        else:
            nodes = self.node_info
            edges = [
                {"source": parent, "target": child}
                for parent, children in self.graph.items()
                for child in children
            ]
        
        return {
            "nodes": nodes,
            "edges": edges,
            "total_nodes": len(nodes),
            "total_edges": len(edges)
        }

def get_knowledge_graph(db: Session) -> KnowledgeGraph:
    return KnowledgeGraph(db)