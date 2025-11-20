"""
AI Log Analyzer
"""

from typing import List, Dict, Any
from datetime import datetime


class LogAnalyzer:
    """Analisador de logs com IA"""
    
    def __init__(self):
        pass
    
    def analyze_logs(self, logs: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analisa logs e identifica padrões problemáticos
        
        Args:
            logs: Lista de logs para analisar
            
        Returns:
            Análise com padrões identificados e sugestões
        """
        analysis = {
            'timestamp': datetime.utcnow().isoformat(),
            'total_logs': len(logs),
            'patterns': [],
            'suggestions': [],
            'severity_distribution': {
                'critical': 0,
                'high': 0,
                'medium': 0,
                'low': 0
            },
            'category_distribution': {},
            'common_issues': []
        }
        
        if not logs:
            return analysis
        
        # Analisar distribuição de severidade
        for log in logs:
            severity = log.get('severity', 'low')
            analysis['severity_distribution'][severity] = analysis['severity_distribution'].get(severity, 0) + 1
            
            category = log.get('category', 'custom')
            analysis['category_distribution'][category] = analysis['category_distribution'].get(category, 0) + 1
        
        # Identificar padrões problemáticos
        patterns = self._identify_patterns(logs)
        analysis['patterns'] = patterns
        
        # Gerar sugestões
        suggestions = self._generate_suggestions(logs, patterns)
        analysis['suggestions'] = suggestions
        
        # Identificar problemas comuns
        common_issues = self._identify_common_issues(logs)
        analysis['common_issues'] = common_issues
        
        return analysis
    
    def _identify_patterns(self, logs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Identifica padrões nos logs"""
        patterns = []
        
        # Agrupar logs por tipo
        logs_by_type = {}
        for log in logs:
            log_type = log.get('log_type', 'custom')
            if log_type not in logs_by_type:
                logs_by_type[log_type] = []
            logs_by_type[log_type].append(log)
        
        # Identificar padrões de UI issues
        if 'ui_issue' in logs_by_type:
            ui_issues = logs_by_type['ui_issue']
            issue_types = {}
            for issue in ui_issues:
                issue_type = issue.get('data', {}).get('type', 'unknown')
                issue_types[issue_type] = issue_types.get(issue_type, 0) + 1
            
            for issue_type, count in issue_types.items():
                if count >= 3:  # Padrão se aparecer 3+ vezes
                    patterns.append({
                        'type': 'recurring_ui_issue',
                        'issue_type': issue_type,
                        'count': count,
                        'severity': 'high' if count >= 10 else 'medium',
                        'message': f'Problema de UI "{issue_type}" ocorre {count} vezes'
                    })
        
        # Identificar padrões de erros
        if 'error' in logs_by_type:
            errors = logs_by_type['error']
            error_messages = {}
            for error in errors:
                message = error.get('data', {}).get('message', 'unknown')
                # Normalizar mensagem (remover IDs dinâmicos, etc.)
                normalized = self._normalize_error_message(message)
                error_messages[normalized] = error_messages.get(normalized, 0) + 1
            
            for message, count in error_messages.items():
                if count >= 2:  # Padrão se aparecer 2+ vezes
                    patterns.append({
                        'type': 'recurring_error',
                        'error_message': message,
                        'count': count,
                        'severity': 'critical' if count >= 5 else 'high',
                        'message': f'Erro "{message}" ocorre {count} vezes'
                    })
        
        return patterns
    
    def _normalize_error_message(self, message: str) -> str:
        """Normaliza mensagem de erro removendo IDs dinâmicos"""
        # Remover UUIDs
        import re
        message = re.sub(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', '<uuid>', message)
        # Remover números longos (possíveis IDs)
        message = re.sub(r'\d{10,}', '<id>', message)
        return message
    
    def _generate_suggestions(self, logs: List[Dict[str, Any]], patterns: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Gera sugestões baseadas nos padrões identificados"""
        suggestions = []
        
        for pattern in patterns:
            if pattern['type'] == 'recurring_ui_issue':
                issue_type = pattern.get('issue_type', '')
                if issue_type == 'small_touch_target':
                    suggestions.append({
                        'type': 'ui_fix',
                        'priority': 'high',
                        'message': 'Aumentar tamanho de botões para melhorar usabilidade em dispositivos touch',
                        'details': {
                            'issue_type': issue_type,
                            'count': pattern['count']
                        }
                    })
                elif issue_type == 'zero_dimensions':
                    suggestions.append({
                        'type': 'ui_fix',
                        'priority': 'high',
                        'message': 'Verificar CSS que pode estar causando elementos com dimensões zero',
                        'details': {
                            'issue_type': issue_type,
                            'count': pattern['count']
                        }
                    })
                elif issue_type == 'overlapping':
                    suggestions.append({
                        'type': 'ui_fix',
                        'priority': 'medium',
                        'message': 'Ajustar z-index e posicionamento para evitar sobreposição de elementos',
                        'details': {
                            'issue_type': issue_type,
                            'count': pattern['count']
                        }
                    })
            
            elif pattern['type'] == 'recurring_error':
                suggestions.append({
                    'type': 'error_fix',
                    'priority': 'critical' if pattern['severity'] == 'critical' else 'high',
                    'message': f'Investigar e corrigir erro recorrente: {pattern.get("error_message", "unknown")}',
                    'details': {
                        'error_message': pattern.get('error_message'),
                        'count': pattern['count']
                    }
                })
        
        return suggestions
    
    def _identify_common_issues(self, logs: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Identifica problemas comuns"""
        issues = []
        
        # Contar problemas por tipo
        issue_counts = {}
        for log in logs:
            if log.get('log_type') == 'ui_issue':
                issue_type = log.get('data', {}).get('type', 'unknown')
                issue_counts[issue_type] = issue_counts.get(issue_type, 0) + 1
        
        # Ordenar por frequência
        sorted_issues = sorted(issue_counts.items(), key=lambda x: x[1], reverse=True)
        
        for issue_type, count in sorted_issues[:5]:  # Top 5
            issues.append({
                'type': issue_type,
                'count': count,
                'percentage': (count / len(logs)) * 100 if logs else 0
            })
        
        return issues

