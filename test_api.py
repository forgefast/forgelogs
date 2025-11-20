#!/usr/bin/env python3
"""
Script de teste da API ForgeLogs
"""

import requests
import json
import time

BASE_URL = "http://localhost:8002"

def test_create_log():
    """Testa criação de log"""
    print("Testando criação de log...")
    
    log_data = {
        "session_id": "test-session-1",
        "application_id": "test-app",
        "page_url": "http://localhost:3000",
        "log_type": "ui_issue",
        "severity": "high",
        "category": "ui",
        "data": {
            "type": "small_touch_target",
            "message": "Botão muito pequeno",
            "element": "button.save"
        },
        "metadata": {
            "user_agent": "Mozilla/5.0",
            "viewport": {"width": 1920, "height": 1080}
        }
    }
    
    try:
        response = requests.post(f"{BASE_URL}/api/logs", json=log_data, timeout=5)
        print(f"Status: {response.status_code}")
        if response.status_code == 201:
            print(f"✅ Log criado com sucesso!")
            print(f"Response: {json.dumps(response.json(), indent=2)}")
            return response.json().get('id')
        else:
            print(f"❌ Erro: {response.status_code}")
            print(f"Response: {response.text}")
            return None
    except requests.exceptions.ConnectionError:
        print("❌ Erro: Servidor não está rodando. Inicie o servidor primeiro.")
        return None
    except Exception as e:
        print(f"❌ Erro: {e}")
        return None

def test_get_logs():
    """Testa consulta de logs"""
    print("\nTestando consulta de logs...")
    
    try:
        response = requests.get(f"{BASE_URL}/api/logs?application_id=test-app", timeout=5)
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            logs = response.json()
            print(f"✅ Encontrados {len(logs)} logs")
            if logs:
                print(f"Primeiro log: {json.dumps(logs[0], indent=2)}")
            return True
        else:
            print(f"❌ Erro: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Erro: Servidor não está rodando.")
        return False
    except Exception as e:
        print(f"❌ Erro: {e}")
        return False

def test_analytics():
    """Testa endpoint de analytics"""
    print("\nTestando analytics...")
    
    try:
        response = requests.get(f"{BASE_URL}/api/analytics?application_id=test-app", timeout=5)
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            analytics = response.json()
            print(f"✅ Analytics obtidos com sucesso!")
            print(f"Total logs: {analytics.get('total_logs', 0)}")
            print(f"Logs por tipo: {analytics.get('logs_by_type', {})}")
            return True
        else:
            print(f"❌ Erro: {response.status_code}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Erro: Servidor não está rodando.")
        return False
    except Exception as e:
        print(f"❌ Erro: {e}")
        return False

def test_ai_analysis():
    """Testa análise com IA"""
    print("\nTestando análise com IA...")
    
    try:
        response = requests.get(f"{BASE_URL}/api/analytics/ai-analysis?application_id=test-app&limit=100", timeout=10)
        print(f"Status: {response.status_code}")
        if response.status_code == 200:
            analysis = response.json()
            print(f"✅ Análise com IA obtida com sucesso!")
            print(f"Total logs analisados: {analysis.get('total_logs', 0)}")
            print(f"Padrões identificados: {len(analysis.get('patterns', []))}")
            print(f"Sugestões: {len(analysis.get('suggestions', []))}")
            return True
        else:
            print(f"❌ Erro: {response.status_code}")
            print(f"Response: {response.text}")
            return False
    except requests.exceptions.ConnectionError:
        print("❌ Erro: Servidor não está rodando.")
        return False
    except Exception as e:
        print(f"❌ Erro: {e}")
        return False

if __name__ == "__main__":
    print("=" * 60)
    print("Teste da API ForgeLogs")
    print("=" * 60)
    
    # Aguardar um pouco para servidor iniciar se necessário
    time.sleep(1)
    
    log_id = test_create_log()
    if log_id:
        test_get_logs()
        test_analytics()
        test_ai_analysis()
    
    print("\n" + "=" * 60)
    print("Testes concluídos")
    print("=" * 60)

