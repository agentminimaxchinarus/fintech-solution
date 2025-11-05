#!/usr/bin/env python3
"""
Временный скрипт для запуска оркестратора с секретами
"""
import os
import sys
import subprocess

def main():
    print("🔑 Установка секретов для развертывания...")
    
    # Устанавливаем секреты как переменные окружения
    os.environ['VERCEL_TOKEN'] = sys.argv[1] if len(sys.argv) > 1 else 'vercel_token_here'
    os.environ['RAILWAY_TOKEN'] = sys.argv[2] if len(sys.argv) > 2 else 'railway_token_here'
    os.environ['DEPLOYER_EMAIL'] = sys.argv[3] if len(sys.argv) > 3 else 'deployer@example.com'
    os.environ['SUPABASE_ACCESS_TOKEN'] = 'sbp_oauth_d8ff37b4bf875d09233ded5e1d358046bcecb854'
    os.environ['SUPABASE_PROJECT_ID'] = 'jxonatodvalgeftpcirb'
    os.environ['SUPABASE_URL'] = 'https://jxonatodvalgeftpcirb.supabase.co'
    os.environ['SUPABASE_ANON_KEY'] = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp4b25hdG9kdmFsZ2VmdHBjaXJiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTM1NTY2ODgsImV4cCI6MjA2OTEzMjY4OH0.7I36wcZrauyLSmJ8J0FQhgFWBAWp00AF4WwdFzAa1xk'
    os.environ['SUPABASE_SERVICE_ROLE_KEY'] = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imp4b25hdG9kdmFsZ2VmdHBjaXJiIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MzU1NjY4OCwiZXhwIjoyMDY5MTMyNjg4fQ.XOqyBghvoz1XdpjjyFBO4x0joBqBDQBYfG4Wj0FGqS0'
    
    print("🚀 Запуск оркестратора развертывания...")
    
    # Запускаем оркестратор
    try:
        result = subprocess.run([sys.executable, 'orchestrator.py'], cwd='/workspace/Финтех Решение/deploy', check=True)
        print("✅ Развертывание завершено успешно!")
    except subprocess.CalledProcessError as e:
        print(f"❌ Ошибка при выполнении оркестратора: {e}")
        sys.exit(1)
    except Exception as e:
        print(f"❌ Неожиданная ошибка: {e}")
        sys.exit(1)

if __name__ == '__main__':
    main()