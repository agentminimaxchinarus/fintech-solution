#!/usr/bin/env python3
"""
Railway Backend Deployment Automation Script
Автоматизация развертывания 5 микросервисов финтех системы на Railway
"""

import os
import subprocess
import requests
import json
import time
from typing import Dict, List, Optional

class RailwayDeployer:
    def __init__(self, token: str, project_name: str = "fintech-solution"):
        self.token = token
        self.project_name = project_name
        self.base_url = "https://railway.app/api"
        self.headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        self.project_id = None
        self.services = {}
        
    def create_project(self) -> Dict:
        """Создание нового проекта на Railway"""
        print("🚀 Создание проекта Railway...")
        
        payload = {
            "name": self.project_name,
            "description": "Fintech Solution Backend Services"
        }
        
        response = requests.post(
            f"{self.base_url}/projects",
            headers=self.headers,
            json=payload
        )
        
        if response.status_code == 200:
            project = response.json()
            self.project_id = project['id']
            print(f"✅ Проект создан: {self.project_id}")
            return project
        else:
            print(f"❌ Ошибка создания проекта: {response.status_code}")
            print(response.text)
            raise Exception(f"Failed to create Railway project: {response.status_code}")

    def create_service(self, service_name: str, port: int, build_command: str, start_command: str) -> Dict:
        """Создание отдельного сервиса"""
        print(f"🔧 Создание сервиса {service_name}...")
        
        payload = {
            "projectId": self.project_id,
            "name": service_name,
            "buildCommand": build_command,
            "startCommand": start_command,
            "port": port,
            "healthcheckPath": "/health",
            "healthcheckTimeout": 300
        }
        
        response = requests.post(
            f"{self.base_url}/services",
            headers=self.headers,
            json=payload
        )
        
        if response.status_code == 200:
            service = response.json()
            self.services[service_name] = service
            print(f"✅ Сервис {service_name} создан")
            return service
        else:
            print(f"❌ Ошибка создания сервиса {service_name}: {response.status_code}")
            print(response.text)
            raise Exception(f"Failed to create service {service_name}")

    def set_environment_variables(self, service_name: str, env_vars: Dict[str, str]) -> bool:
        """Установка переменных окружения для сервиса"""
        print(f"⚙️ Настройка переменных окружения для {service_name}...")
        
        service_id = self.services[service_name]['id']
        
        for key, value in env_vars.items():
            payload = {
                "serviceId": service_id,
                "key": key,
                "value": value
            }
            
            response = requests.post(
                f"{self.base_url}/environment",
                headers=self.headers,
                json=payload
            )
            
            if response.status_code == 200:
                print(f"  ✅ {key} установлена")
            else:
                print(f"  ❌ Ошибка установки {key}: {response.status_code}")

    def deploy_all_services(self):
        """Развертывание всех 5 основных микросервисов"""
        print("🎯 Начинаю развертывание всех сервисов...")
        
        # Создание проекта
        self.create_project()
        
        # Конфигурации сервисов
        services_config = [
            {
                "name": "api-gateway",
                "port": 3000,
                "build_command": "cd src/api-gateway && npm install",
                "start_command": "cd src/api-gateway && npm start",
                "env_vars": {
                    "NODE_ENV": "production",
                    "PORT": "3000",
                    "SERVICE_NAME": "api-gateway"
                }
            },
            {
                "name": "payments-service",
                "port": 3001,
                "build_command": "cd src/payments-service && npm install",
                "start_command": "cd src/payments-service && npm start",
                "env_vars": {
                    "NODE_ENV": "production",
                    "PORT": "3001",
                    "SERVICE_NAME": "payments-service"
                }
            },
            {
                "name": "user-service",
                "port": 3002,
                "build_command": "cd src/user-service && npm install",
                "start_command": "cd src/user-service && npm start",
                "env_vars": {
                    "NODE_ENV": "production",
                    "PORT": "3002",
                    "SERVICE_NAME": "user-service"
                }
            },
            {
                "name": "settlement-service",
                "port": 3003,
                "build_command": "cd src/settlement-service && npm install",
                "start_command": "cd src/settlement-service && npm start",
                "env_vars": {
                    "NODE_ENV": "production",
                    "PORT": "3003",
                    "SERVICE_NAME": "settlement-service"
                }
            },
            {
                "name": "aml-service",
                "port": 3004,
                "build_command": "cd src/aml-service && npm install",
                "start_command": "cd src/aml-service && npm start",
                "env_vars": {
                    "NODE_ENV": "production",
                    "PORT": "3004",
                    "SERVICE_NAME": "aml-service"
                }
            }
        ]
        
        # Создание всех сервисов
        for config in services_config:
            self.create_service(
                config["name"],
                config["port"],
                config["build_command"],
                config["start_command"]
            )
            
            # Настройка переменных окружения
            self.set_environment_variables(config["name"], config["env_vars"])
            
            print(f"✅ Сервис {config['name']} настроен")

        print("🎉 Все микросервисы развернуты!")
        
        # Ожидание деплоя
        print("⏳ Ожидание развертывания сервисов...")
        time.sleep(60)
        
        return self.get_deploy_status()

    def get_deploy_status(self) -> Dict:
        """Получение статуса развертывания"""
        print("🔍 Проверка статуса развертывания...")
        
        status_report = {
            "project_id": self.project_id,
            "services": {},
            "urls": {}
        }
        
        for service_name, service in self.services.items():
            service_id = service['id']
            
            # Получение деталей сервиса
            response = requests.get(
                f"{self.base_url}/services/{service_id}",
                headers=self.headers
            )
            
            if response.status_code == 200:
                service_details = response.json()
                status_report["services"][service_name] = {
                    "id": service_id,
                    "status": service_details.get('status', 'unknown'),
                    "url": service_details.get('publicUrl', 'not available')
                }
                
                if service_details.get('publicUrl'):
                    status_report["urls"][service_name] = service_details['publicUrl']
                    
                print(f"  {service_name}: {service_details.get('status', 'unknown')}")
        
        return status_report

def main():
    """Главная функция развертывания"""
    railway_token = os.getenv('RAILWAY_TOKEN')
    
    if not railway_token:
        print("❌ RAILWAY_TOKEN не найден в переменных окружения")
        return
    
    print("🚀 Начинаю автоматическое развертывание на Railway...")
    
    deployer = RailwayDeployer(railway_token, "fintech-solution")
    
    try:
        # Развертывание всех сервисов
        status = deployer.deploy_all_services()
        
        # Сохранение результатов
        with open('/workspace/deploy/railway_deploy_status.json', 'w') as f:
            json.dump(status, f, indent=2)
        
        print("\n" + "="*50)
        print("🎉 РАЗВЕРТЫВАНИЕ RAILWAY ЗАВЕРШЕНО!")
        print("="*50)
        print(f"📊 Проект ID: {status['project_id']}")
        print("🔗 URLs сервисов:")
        for service, url in status['urls'].items():
            print(f"  {service}: {url}")
        print("="*50)
        
    except Exception as e:
        print(f"❌ Ошибка развертывания: {e}")

if __name__ == "__main__":
    main()