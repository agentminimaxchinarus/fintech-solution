#!/usr/bin/env python3
"""
Vercel Frontend Deployment Automation Script
Автоматизация развертывания 5 фронтенд приложений на Vercel
"""

import os
import subprocess
import requests
import json
import time
from typing import Dict, List, Optional

class VercelDeployer:
    def __init__(self, token: str):
        self.token = token
        self.base_url = "https://api.vercel.com"
        self.headers = {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json"
        }
        self.projects = {}
        
    def get_user_info(self) -> Dict:
        """Получение информации о пользователе"""
        print("🔍 Получение информации о пользователе Vercel...")
        
        response = requests.get(
            f"{self.base_url}/v1/user",
            headers=self.headers
        )
        
        if response.status_code == 200:
            user_info = response.json()
            print(f"✅ Подключен к Vercel как: {user_info.get('name', 'Unknown')}")
            return user_info
        else:
            print(f"❌ Ошибка аутентификации: {response.status_code}")
            raise Exception(f"Vercel authentication failed: {response.status_code}")

    def create_project(self, project_name: str, description: str, framework: str = "vite") -> Dict:
        """Создание нового проекта на Vercel"""
        print(f"🚀 Создание проекта {project_name}...")
        
        payload = {
            "name": project_name,
            "description": description,
            "framework": framework,
            "gitRepository": {
                "type": "github"
            },
            "buildCommand": "npm run build" if framework == "vite" else "yarn build",
            "outputDirectory": "dist",
            "installCommand": "npm install" if framework == "vite" else "yarn install",
            "devCommand": "npm run dev" if framework == "vite" else "yarn dev"
        }
        
        response = requests.post(
            f"{self.base_url}/v10/projects",
            headers=self.headers,
            json=payload
        )
        
        if response.status_code == 201 or response.status_code == 200:
            project = response.json()
            self.projects[project_name] = project
            print(f"✅ Проект {project_name} создан")
            return project
        else:
            print(f"❌ Ошибка создания проекта {project_name}: {response.status_code}")
            print(response.text)
            # Если проект уже существует, попробуем получить его
            return self.get_existing_project(project_name)

    def get_existing_project(self, project_name: str) -> Dict:
        """Получение существующего проекта"""
        response = requests.get(
            f"{self.base_url}/v10/projects/{project_name}",
            headers=self.headers
        )
        
        if response.status_code == 200:
            project = response.json()
            self.projects[project_name] = project
            print(f"✅ Найден существующий проект {project_name}")
            return project
        else:
            raise Exception(f"Project {project_name} not found")

    def set_environment_variables(self, project_name: str, env_vars: Dict[str, str], target: str = "production") -> bool:
        """Установка переменных окружения для проекта"""
        print(f"⚙️ Настройка переменных окружения для {project_name}...")
        
        project_id = self.projects[project_name]['id']
        
        for key, value in env_vars.items():
            payload = {
                "key": key,
                "value": value,
                "type": "encrypted",
                "target": [target]
            }
            
            response = requests.post(
                f"{self.base_url}/v10/projects/{project_id}/env",
                headers=self.headers,
                json=payload
            )
            
            if response.status_code == 201 or response.status_code == 200:
                print(f"  ✅ {key} установлена")
            else:
                print(f"  ⚠️ Не удалось установить {key}: {response.status_code}")

    def upload_files(self, project_name: str, local_path: str) -> bool:
        """Загрузка файлов проекта"""
        print(f"📤 Загрузка файлов для {project_name}...")
        
        project_id = self.projects[project_name]['id']
        
        # Создание архива проекта
        import tarfile
        import tempfile
        
        with tempfile.NamedTemporaryFile(suffix='.tar.gz', delete=False) as temp_tar:
            with tarfile.open(temp_tar.name, 'w:gz') as tar:
                tar.add(local_path, arcname=os.path.basename(local_path))
            
            # Загрузка файлов через CLI (более надежный способ)
            try:
                # Установка Vercel CLI
                subprocess.run(['npm', 'install', '-g', 'vercel'], check=True, capture_output=True)
                
                # Развертывание через CLI
                os.chdir(local_path)
                result = subprocess.run([
                    'vercel', '--token', self.token, '--prod', '--yes'
                ], capture_output=True, text=True, check=True)
                
                print(f"✅ Проект {project_name} развернут через Vercel CLI")
                return True
                
            except subprocess.CalledProcessError as e:
                print(f"❌ Ошибка развертывания {project_name}: {e}")
                print(f"Stderr: {e.stderr}")
                return False

    def deploy_all_frontend_apps(self, apps_config: List[Dict]) -> Dict:
        """Развертывание всех фронтенд приложений"""
        print("🎯 Начинаю развертывание всех фронтенд приложений...")
        
        # Получение информации о пользователе
        self.get_user_info()
        
        deploy_results = {
            "deployed_apps": {},
            "urls": {}
        }
        
        for app_config in apps_config:
            app_name = app_config["name"]
            local_path = app_config["local_path"]
            env_vars = app_config.get("env_vars", {})
            
            try:
                # Создание проекта
                self.create_project(
                    app_name,
                    app_config["description"],
                    app_config.get("framework", "vite")
                )
                
                # Установка переменных окружения
                if env_vars:
                    self.set_environment_variables(app_name, env_vars)
                
                # Загрузка и развертывание
                if self.upload_files(app_name, local_path):
                    deploy_results["deployed_apps"][app_name] = "success"
                    print(f"✅ {app_name} развернут успешно")
                else:
                    deploy_results["deployed_apps"][app_name] = "failed"
                    print(f"❌ Ошибка развертывания {app_name}")
                    
            except Exception as e:
                deploy_results["deployed_apps"][app_name] = f"error: {str(e)}"
                print(f"❌ Ошибка с {app_name}: {e}")
        
        return deploy_results

def main():
    """Главная функция развертывания Vercel"""
    vercel_token = os.getenv('VERCEL_TOKEN')
    
    if not vercel_token:
        print("❌ VERCEL_TOKEN не найден в переменных окружения")
        return
    
    print("🚀 Начинаю автоматическое развертывание фронтенда на Vercel...")
    
    deployer = VercelDeployer(vercel_token)
    
    # Конфигурации приложений
    apps_config = [
        {
            "name": "fintech-solution-main",
            "description": "Основное финтех приложение",
            "local_path": "/workspace/Финтех Решение/fintech-solution",
            "framework": "vite",
            "env_vars": {
                "VITE_API_BASE_URL": "https://api-gateway.up.railway.app",
                "VITE_SUPABASE_URL": os.getenv('SUPABASE_URL', ''),
                "VITE_SUPABASE_ANON_KEY": os.getenv('SUPABASE_ANON_KEY', '')
            }
        },
        {
            "name": "fintech-admin-web",
            "description": "Административная панель",
            "local_path": "/workspace/Финтех Решение/admin-web",
            "framework": "vite",
            "env_vars": {
                "VITE_API_BASE_URL": "https://api-gateway.up.railway.app",
                "VITE_SUPABASE_URL": os.getenv('SUPABASE_URL', ''),
                "VITE_SUPABASE_ANON_KEY": os.getenv('SUPABASE_ANON_KEY', '')
            }
        },
        {
            "name": "fintech-b2b-portal",
            "description": "B2B портал",
            "local_path": "/workspace/Финтех Решение/b2b-portal",
            "framework": "vite",
            "env_vars": {
                "VITE_API_BASE_URL": "https://api-gateway.up.railway.app",
                "VITE_SUPABASE_URL": os.getenv('SUPABASE_URL', ''),
                "VITE_SUPABASE_ANON_KEY": os.getenv('SUPABASE_ANON_KEY', '')
            }
        },
        {
            "name": "fintech-merchant-widgets",
            "description": "Виджеты мерчантов",
            "local_path": "/workspace/Финтех Решение/merchant-widgets",
            "framework": "vite",
            "env_vars": {
                "VITE_API_BASE_URL": "https://api-gateway.up.railway.app",
                "VITE_SUPABASE_URL": os.getenv('SUPABASE_URL', ''),
                "VITE_SUPABASE_ANON_KEY": os.getenv('SUPABASE_ANON_KEY', '')
            }
        },
        {
            "name": "fintech-p2p-app",
            "description": "P2P приложение",
            "local_path": "/workspace/Финтех Решение/p2p-app",
            "framework": "vite",
            "env_vars": {
                "VITE_API_BASE_URL": "https://api-gateway.up.railway.app",
                "VITE_SUPABASE_URL": os.getenv('SUPABASE_URL', ''),
                "VITE_SUPABASE_ANON_KEY": os.getenv('SUPABASE_ANON_KEY', '')
            }
        }
    ]
    
    try:
        # Развертывание всех приложений
        results = deployer.deploy_all_frontend_apps(apps_config)
        
        # Сохранение результатов
        with open('/workspace/deploy/vercel_deploy_status.json', 'w') as f:
            json.dump(results, f, indent=2)
        
        print("\n" + "="*50)
        print("🎉 РАЗВЕРТЫВАНИЕ VERCEL ЗАВЕРШЕНО!")
        print("="*50)
        print("📊 Результаты развертывания:")
        for app, status in results["deployed_apps"].items():
            print(f"  {app}: {status}")
        print("="*50)
        
    except Exception as e:
        print(f"❌ Общая ошибка развертывания Vercel: {e}")

if __name__ == "__main__":
    main()