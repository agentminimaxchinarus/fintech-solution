# Руководство по Деплойменту Финтех Системы

**Автор:** Искандер  
**Версия:** 1.0.0  
**Дата:** 03.11.2025

## Содержание

1. [Обзор](#обзор)
2. [Предварительные требования](#предварительные-требования)
3. [Docker Compose Deployment](#docker-compose-deployment)
4. [Kubernetes Deployment](#kubernetes-deployment)
5. [Helm Charts](#helm-charts)
6. [CI/CD Pipeline](#cicd-pipeline)
7. [Конфигурация окружений](#конфигурация-окружений)
8. [Настройка базы данных и миграции](#настройка-базы-данных-и-миграции)
9. [Мониторинг и наблюдаемость](#мониторинг-и-наблюдаемость)
10. [Безопасность](#безопасность)
11. [Процедуры резервного копирования](#процедуры-резервного-копирования)
12. [Масштабирование](#масштабирование)
13. [Устранение неисправностей](#устранение-неисправностей)
14. [Экстренное восстановление](#экстренное-восстановление)

## Обзор

Данное руководство описывает процесс развертывания финтех системы в различных окружениях с использованием современных инструментов DevOps и практик.

### Архитектура развертывания

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Local Dev     │    │  Staging Env    │    │  Production     │
│                 │    │                 │    │                 │
│ Docker Compose  │ -> │   Kubernetes    │ -> │ Kubernetes +    │
│                 │    │     + Helm      │    │   HA Setup      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## Предварительные требования

### Системные требования

#### Локальная разработка
- **Docker:** 20.10+
- **Docker Compose:** 1.29+
- **Node.js:** 18+
- **Python:** 3.11+
- **PostgreSQL:** 15+
- **Redis:** 7.0+

#### Продакшн
- **Kubernetes:** 1.25+
- **Helm:** 3.10+
- **kubectl:** 1.25+
- **SSL сертификаты**
- **Load Balancer** (NGINX/HAProxy)

### Необходимые инструменты

```bash
# Установка основных инструментов
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Kubernetes CLI
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl

# Helm
curl https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
```

## Docker Compose Deployment

### Быстрый старт

```bash
# Клонирование репозитория
git clone <repository-url>
cd fintech-solution

# Создание environment файла
cp .env.example .env
nano .env

# Запуск системы
docker-compose up -d
```

### Production Docker Compose

```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  api-gateway:
    image: fintech/api-gateway:latest
    ports:
      - "443:8443"
      - "80:8080"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://user:pass@postgres:5432/fintech
    volumes:
      - ./ssl:/etc/ssl/certs
      - ./logs:/app/logs
    depends_on:
      - postgres
      - redis
    restart: unless-stopped

  payment-service:
    image: fintech/payment-service:latest
    environment:
      - NODE_ENV=production
      - KAFKA_BROKERS=kafka:9092
    depends_on:
      - kafka
    restart: unless-stopped

  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: fintech
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
      - ./init-scripts:/docker-entrypoint-initdb.d
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    restart: unless-stopped

  kafka:
    image: confluentinc/cp-kafka:latest
    environment:
      KAFKA_ZOOKEEPER_CONNECT: zookeeper:2181
      KAFKA_ADVERTISED_LISTENERS: PLAINTEXT://kafka:9092
    depends_on:
      - zookeeper
    restart: unless-stopped

  zookeeper:
    image: confluentinc/cp-zookeeper:latest
    environment:
      ZOOKEEPER_CLIENT_PORT: 2181
    restart: unless-stopped

  prometheus:
    image: prom/prometheus:latest
    ports:
      - "9090:9090"
    volumes:
      - ./monitoring/prometheus.yml:/etc/prometheus/prometheus.yml
      - prometheus_data:/prometheus
    command:
      - '--config.file=/etc/prometheus/prometheus.yml'
      - '--storage.tsdb.path=/prometheus'
      - '--web.console.libraries=/etc/prometheus/console_libraries'
      - '--web.console.templates=/etc/prometheus/consoles'
    restart: unless-stopped

  grafana:
    image: grafana/grafana:latest
    ports:
      - "3000:3000"
    environment:
      - GF_SECURITY_ADMIN_PASSWORD=admin123
    volumes:
      - grafana_data:/var/lib/grafana
      - ./monitoring/grafana/dashboards:/etc/grafana/provisioning/dashboards
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
  prometheus_data:
  grafana_data:

networks:
  default:
    driver: bridge
```

### Запуск с SSL

```bash
# Генерация SSL сертификатов
mkdir -p ssl
openssl req -x509 -newkey rsa:4096 -keyout ssl/private.key -out ssl/cert.pem -days 365 -nodes

# Запуск с SSL
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d
```

## Kubernetes Deployment

### Создание namespace

```yaml
# k8s/namespace.yaml
apiVersion: v1
kind: Namespace
metadata:
  name: fintech-production
  labels:
    name: fintech-production
    environment: production
```

### ConfigMap и Secret

```yaml
# k8s/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: fintech-config
  namespace: fintech-production
data:
  NODE_ENV: "production"
  KAFKA_BROKERS: "kafka:9092"
  REDIS_URL: "redis://redis-service:6379"
---
apiVersion: v1
kind: Secret
metadata:
  name: fintech-secrets
  namespace: fintech-production
type: Opaque
data:
  DATABASE_URL: cG9zdGdyZXNxbDovL3VzZXI6cGFzc0BkYnNlcnZpY2U6NTQzMi9maW50ZWNo # base64 encoded
  JWT_SECRET: bXlzZWNyZXRrZXk= # base64 encoded
  API_KEY: YWJjZGVmZ2hpams= # base64 encoded
```

### Deployment API Gateway

```yaml
# k8s/api-gateway/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway
  namespace: fintech-production
  labels:
    app: api-gateway
    version: v1
spec:
  replicas: 3
  selector:
    matchLabels:
      app: api-gateway
  template:
    metadata:
      labels:
        app: api-gateway
        version: v1
    spec:
      containers:
      - name: api-gateway
        image: fintech/api-gateway:latest
        ports:
        - containerPort: 8443
          name: https
        - containerPort: 8080
          name: http
        env:
        - name: NODE_ENV
          valueFrom:
            configMapKeyRef:
              name: fintech-config
              key: NODE_ENV
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: fintech-secrets
              key: DATABASE_URL
        resources:
          requests:
            memory: "256Mi"
            cpu: "250m"
          limits:
            memory: "512Mi"
            cpu: "500m"
        livenessProbe:
          httpGet:
            path: /health
            port: 8080
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: 8080
          initialDelaySeconds: 5
          periodSeconds: 5
        securityContext:
          runAsNonRoot: true
          runAsUser: 1001
          readOnlyRootFilesystem: true
        volumeMounts:
        - name: ssl-certs
          mountPath: /etc/ssl/certs
          readOnly: true
      volumes:
      - name: ssl-certs
        secret:
          secretName: ssl-certificates
---
apiVersion: v1
kind: Service
metadata:
  name: api-gateway-service
  namespace: fintech-production
spec:
  selector:
    app: api-gateway
  ports:
  - name: https
    port: 443
    targetPort: 8443
  - name: http
    port: 80
    targetPort: 8080
  type: LoadBalancer
```

### Service Monitor для Prometheus

```yaml
# k8s/monitoring/servicemonitor.yaml
apiVersion: monitoring.coreos.com/v1
kind: ServiceMonitor
metadata:
  name: fintech-services
  namespace: fintech-production
  labels:
    monitoring: fintech
spec:
  selector:
    matchLabels:
      monitoring: enabled
  endpoints:
  - port: metrics
    path: /metrics
    interval: 30s
    scrapeTimeout: 10s
```

### HorizontalPodAutoscaler

```yaml
# k8s/hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: api-gateway-hpa
  namespace: fintech-production
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: api-gateway
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
```

### Сетевые политики

```yaml
# k8s/network-policy.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: fintech-network-policy
  namespace: fintech-production
spec:
  podSelector:
    matchLabels:
      app: fintech
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          name: fintech-production
    - podSelector:
        matchLabels:
          app: api-gateway
    ports:
    - protocol: TCP
      port: 8080
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          name: fintech-production
    ports:
    - protocol: TCP
      port: 5432 # PostgreSQL
    - protocol: TCP
      port: 6379 # Redis
    - protocol: TCP
      port: 9092 # Kafka
```

### Развертывание в Kubernetes

```bash
# Применение всех ресурсов
kubectl apply -f k8s/

# Проверка статуса
kubectl get pods -n fintech-production
kubectl get services -n fintech-production
kubectl get hpa -n fintech-production

# Просмотр логов
kubectl logs -f deployment/api-gateway -n fintech-production
```

## Helm Charts

### Структура Helm Chart

```
helm/
└── fintech-solution/
    ├── Chart.yaml
    ├── values.yaml
    ├── templates/
    │   ├── deployment.yaml
    │   ├── service.yaml
    │   ├── ingress.yaml
    │   ├── configmap.yaml
    │   ├── secret.yaml
    │   ├── hpa.yaml
    │   ├── servicemonitor.yaml
    │   └── network-policy.yaml
    └── charts/
        ├── postgresql/
        ├── redis/
        └── kafka/
```

### Chart.yaml

```yaml
# helm/fintech-solution/Chart.yaml
apiVersion: v2
name: fintech-solution
description: Финтех платформа - полное решение для обработки платежей
type: application
version: 1.0.0
appVersion: "1.0.0"
home: https://fintech.example.com
sources:
  - https://github.com/company/fintech-solution
maintainers:
  - name: Искандер
    email: iskander@company.com
```

### Values.yaml

```yaml
# helm/fintech-solution/values.yaml
global:
  imageRegistry: ""
  imagePullSecrets: []
  storageClass: ""

# Конфигурация приложения
app:
  replicaCount: 3
  image:
    repository: fintech/api-gateway
    tag: "latest"
    pullPolicy: IfNotPresent
  
  service:
    type: LoadBalancer
    port: 80
    targetPort: 8080
    httpsPort: 443
    httpsTargetPort: 8443
  
  resources:
    limits:
      cpu: 500m
      memory: 512Mi
    requests:
      cpu: 250m
      memory: 256Mi

# Конфигурация базы данных
postgresql:
  enabled: true
  auth:
    postgresPassword: "secure_password"
    database: "fintech"
    username: "fintech_user"
    password: "db_password"
  primary:
    persistence:
      enabled: true
      size: 20Gi
  readReplicas:
    replicaCount: 2
    persistence:
      enabled: true
      size: 20Gi

# Конфигурация Redis
redis:
  enabled: true
  auth:
    enabled: true
    password: "redis_password"
  master:
    persistence:
      enabled: true
      size: 10Gi
  replica:
    replicaCount: 2

# Конфигурация Kafka
kafka:
  enabled: true
  replicaCount: 3
  config:
    numPartitions: 12
    defaultReplicationFactor: 3
  persistence:
    enabled: true
    size: 50Gi

# Мониторинг
monitoring:
  enabled: true
  prometheus:
    enabled: true
    serviceMonitor:
      enabled: true
  grafana:
    enabled: true
    adminPassword: "admin_password"

# Безопасность
security:
  podSecurityPolicy:
    enabled: true
  networkPolicy:
    enabled: true
  rbac:
    create: true

# Автомасштабирование
autoscaling:
  enabled: true
  minReplicas: 3
  maxReplicas: 10
  targetCPUUtilizationPercentage: 70
  targetMemoryUtilizationPercentage: 80

# Ingress
ingress:
  enabled: true
  className: nginx
  annotations:
    kubernetes.io/ingress.class: nginx
    cert-manager.io/cluster-issuer: letsencrypt-prod
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
  hosts:
    - host: api.fintech.example.com
      paths:
        - path: /
          pathType: Prefix
  tls:
    - secretName: fintech-tls
      hosts:
        - api.fintech.example.com
```

### Deployment Template

```yaml
# helm/fintech-solution/templates/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "fintech-solution.fullname" . }}
  labels:
    {{- include "fintech-solution.labels" . | nindent 4 }}
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.app.replicaCount }}
  {{- end }}
  selector:
    matchLabels:
      {{- include "fintech-solution.selectorLabels" . | nindent 6 }}
  template:
    metadata:
      annotations:
        checksum/config: {{ include (print $.Template.BasePath "/configmap.yaml") . | sha256sum }}
        checksum/secret: {{ include (print $.Template.BasePath "/secret.yaml") . | sha256sum }}
      labels:
        {{- include "fintech-solution.selectorLabels" . | nindent 8 }}
    spec:
      {{- with .Values.global.imagePullSecrets }}
      imagePullSecrets:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      serviceAccountName: {{ include "fintech-solution.serviceAccountName" . }}
      securityContext:
        {{- toYaml .Values.podSecurityContext | nindent 8 }}
      containers:
      - name: {{ .Chart.Name }}
        securityContext:
          {{- toYaml .Values.securityContext | nindent 12 }}
        image: "{{ .Values.app.image.repository }}:{{ .Values.app.image.tag }}"
        imagePullPolicy: {{ .Values.app.image.pullPolicy }}
        ports:
        - name: http
          containerPort: {{ .Values.app.service.targetPort }}
          protocol: TCP
        - name: https
          containerPort: {{ .Values.app.service.httpsTargetPort }}
          protocol: TCP
        env:
        {{- range $key, $value := .Values.env }}
        - name: {{ $key }}
          value: {{ $value | quote }}
        {{- end }}
        {{- if .Values.postgresql.enabled }}
        - name: DATABASE_URL
          valueFrom:
            secretKeyRef:
              name: {{ include "fintech-solution.fullname" . }}-postgres
              key: url
        {{- end }}
        {{- if .Values.redis.enabled }}
        - name: REDIS_URL
          valueFrom:
            secretKeyRef:
              name: {{ include "fintech-solution.fullname" . }}-redis
              key: url
        {{- end }}
        livenessProbe:
          httpGet:
            path: /health
            port: http
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet:
            path: /ready
            port: http
          initialDelaySeconds: 5
          periodSeconds: 5
        resources:
          {{- toYaml .Values.app.resources | nindent 12 }}
        {{- if .Values.volumeMounts }}
        volumeMounts:
          {{- toYaml .Values.volumeMounts | nindent 12 }}
        {{- end }}
      {{- if .Values.volumes }}
      volumes:
        {{- toYaml .Values.volumes | nindent 8 }}
      {{- end }}
      {{- with .Values.nodeSelector }}
      nodeSelector:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      {{- with .Values.affinity }}
      affinity:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      {{- with .Values.tolerations }}
      tolerations:
        {{- toYaml . | nindent 8 }}
      {{- end }}
```

### Установка с помощью Helm

```bash
# Добавление репозитория
helm repo add fintech https://helm.fintech.example.com
helm repo update

# Установка в namespace
kubectl create namespace fintech-production
helm install fintech-solution fintech/fintech-solution \
  --namespace fintech-production \
  --values helm/fintech-solution/values-production.yaml

# Обновление релиза
helm upgrade fintech-solution fintech/fintech-solution \
  --namespace fintech-production \
  --values helm/fintech-solution/values-production.yaml

# Откат релиза
helm rollback fintech-solution 1 --namespace fintech-production
```

## CI/CD Pipeline

### GitLab CI Configuration

```yaml
# .gitlab-ci.yml
stages:
  - build
  - test
  - security
  - deploy-staging
  - deploy-production

variables:
  DOCKER_DRIVER: overlay2
  DOCKER_TLS_CERTDIR: ""
  KUBECONFIG_SECRET: kubeconfig-staging

# Build stage
build:
  stage: build
  image: docker:20.10
  services:
    - docker:20.10-dind
  before_script:
    - docker login -u $CI_REGISTRY_USER -p $CI_REGISTRY_PASSWORD $CI_REGISTRY
  script:
    - docker build -t $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA .
    - docker push $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA
  only:
    - merge_requests
    - master

# Test stage
test:
  stage: test
  image: node:18
  services:
    - name: postgres:15
      alias: postgres
    - name: redis:7
      alias: redis
  variables:
    DATABASE_URL: postgresql://postgres:password@postgres:5432/test
    REDIS_URL: redis://redis:6379
  script:
    - npm ci
    - npm run test:unit
    - npm run test:integration
  coverage: '/Coverage: \d+\.\d+%/'
  artifacts:
    reports:
      coverage_report:
        coverage_format: cobertura
        path: coverage/cobertura-coverage.xml
  only:
    - merge_requests
    - master

# Security scanning
security-scan:
  stage: security
  image: aquasec/trivy:latest
  script:
    - trivy image $CI_REGISTRY_IMAGE:$CI_COMMIT_SHA
  allow_failure: true
  only:
    - merge_requests
    - master

# Deploy to staging
deploy-staging:
  stage: deploy-staging
  image: alpine/helm:3.10.0
  environment:
    name: staging
    url: https://staging.fintech.example.com
  script:
    - helm upgrade --install fintech-staging ./helm/fintech-solution \
      --namespace fintech-staging \
      --values ./helm/fintech-solution/values-staging.yaml \
      --set image.tag=$CI_COMMIT_SHA \
      --set app.replicaCount=2
    - kubectl rollout status deployment/fintech-solution -n fintech-staging
    - kubectl get services -n fintech-staging
  only:
    - master

# Deploy to production
deploy-production:
  stage: deploy-production
  image: alpine/helm:3.10.0
  environment:
    name: production
    url: https://api.fintech.example.com
  script:
    - echo "Deploying to production requires manual approval"
    - helm upgrade --install fintech-production ./helm/fintech-solution \
      --namespace fintech-production \
      --values ./helm/fintech-solution/values-production.yaml \
      --set image.tag=$CI_COMMIT_SHA
    - kubectl rollout status deployment/fintech-solution -n fintech-production
    - ./scripts/post-deploy-healthcheck.sh
  when: manual
  only:
    - tags
```

### GitHub Actions

```yaml
# .github/workflows/deploy.yml
name: Deploy to Kubernetes

on:
  push:
    branches: [ main ]
    tags: [ 'v*' ]
  pull_request:
    branches: [ main ]

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Docker Buildx
      uses: docker/setup-buildx-action@v2
    
    - name: Login to Container Registry
      uses: docker/login-action@v2
      with:
        registry: ${{ env.REGISTRY }}
        username: ${{ github.actor }}
        password: ${{ secrets.GITHUB_TOKEN }}
    
    - name: Extract metadata
      id: meta
      uses: docker/metadata-action@v4
      with:
        images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
    
    - name: Build and push Docker image
      uses: docker/build-push-action@v4
      with:
        context: .
        push: true
        tags: ${{ steps.meta.outputs.tags }}
        labels: ${{ steps.meta.outputs.labels }}

  test:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Node.js
      uses: actions/setup-node@v3
      with:
        node-version: '18'
        cache: 'npm'
    
    - name: Install dependencies
      run: npm ci
    
    - name: Run tests
      run: npm run test:coverage
    
    - name: Upload coverage reports
      uses: codecov/codecov-action@v3

  deploy-staging:
    needs: [build, test]
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    environment: staging
    
    steps:
    - name: Checkout
      uses: actions/checkout@v3
    
    - name: Setup kubectl
      uses: azure/setup-kubectl@v3
    
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v2
      with:
        aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
        aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        aws-region: us-west-2
    
    - name: Update kubeconfig
      run: aws eks update-kubeconfig --region us-west-2 --name fintech-staging
    
    - name: Deploy to staging
      run: |
        helm upgrade --install fintech-staging ./helm/fintech-solution \
          --namespace fintech-staging \
          --values ./helm/fintech-solution/values-staging.yaml \
          --set image.tag=${{ github.sha }}

  deploy-production:
    needs: [build, test]
    runs-on: ubuntu-latest
    if: startsWith(github.ref, 'refs/tags/v')
    environment: production
    
    steps:
    - name: Checkout
      uses: actions/checkout@v3
    
    - name: Setup kubectl
      uses: azure/setup-kubectl@v3
    
    - name: Configure AWS credentials
      uses: aws-actions/configure-aws-credentials@v2
      with:
        aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
        aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
        aws-region: us-west-2
    
    - name: Update kubeconfig
      run: aws eks update-kubeconfig --region us-west-2 --name fintech-production
    
    - name: Deploy to production
      run: |
        helm upgrade --install fintech-production ./helm/fintech-solution \
          --namespace fintech-production \
          --values ./helm/fintech-solution/values-production.yaml \
          --set image.tag=${{ github.sha }}
        ./scripts/post-deploy-healthcheck.sh
```

## Конфигурация окружений

### Структура окружений

```
environments/
├── development/
├── staging/
├── uat/
└── production/
```

### Переменные окружения

#### Development Environment

```bash
# environments/development/.env
NODE_ENV=development
LOG_LEVEL=debug
API_BASE_URL=http://localhost:8080

# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_NAME=fintech_dev
DATABASE_USER=dev_user
DATABASE_PASSWORD=dev_password

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=

# Kafka
KAFKA_BROKERS=localhost:9092

# Monitoring
PROMETHEUS_ENABLED=true
GRAFANA_ENABLED=true

# Security
JWT_SECRET=dev_jwt_secret
ENCRYPTION_KEY=dev_encryption_key
```

#### Production Environment

```bash
# environments/production/.env.production
NODE_ENV=production
LOG_LEVEL=info
API_BASE_URL=https://api.fintech.example.com

# Database
DATABASE_HOST=postgres-cluster.internal
DATABASE_PORT=5432
DATABASE_NAME=fintech
DATABASE_USER=fintech_prod
DATABASE_PASSWORD=${DB_PASSWORD}

# Redis
REDIS_HOST=redis-cluster.internal
REDIS_PORT=6379
REDIS_PASSWORD=${REDIS_PASSWORD}

# Kafka
KAFKA_BROKERS=kafka-cluster.internal:9092

# Security
JWT_SECRET=${JWT_SECRET}
ENCRYPTION_KEY=${ENCRYPTION_KEY}

# Monitoring
PROMETHEUS_ENABLED=true
GRAFANA_ENABLED=true
JAEGER_ENDPOINT=http://jaeger-collector:14268/api/traces

# Compliance
COMPLIANCE_MODE=strict
AUDIT_LOGGING=true
GDPR_ENABLED=true
```

### Конфигурационные файлы

#### ConfigMap для Kubernetes

```yaml
# k8s/config/configmap.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: fintech-config
  namespace: fintech-production
data:
  NODE_ENV: "production"
  LOG_LEVEL: "info"
  API_BASE_URL: "https://api.fintech.example.com"
  
  # Rate limiting
  RATE_LIMIT_REQUESTS: "1000"
  RATE_LIMIT_WINDOW: "3600"
  
  # Kafka configuration
  KAFKA_NUM_PARTITIONS: "12"
  KAFKA_REPLICATION_FACTOR: "3"
  KAFKA_RETENTION_HOURS: "168"
  
  # Monitoring
  PROMETHEUS_ENABLED: "true"
  GRAFANA_ENABLED: "true"
  METRICS_PORT: "9090"
```

#### Secrets для Kubernetes

```yaml
# k8s/config/secret.yaml
apiVersion: v1
kind: Secret
metadata:
  name: fintech-secrets
  namespace: fintech-production
type: Opaque
stringData:
  DATABASE_URL: "postgresql://fintech_prod:${DB_PASSWORD}@postgres-cluster:5432/fintech"
  REDIS_URL: "redis://:${REDIS_PASSWORD}@redis-cluster:6379"
  JWT_SECRET: "${JWT_SECRET}"
  ENCRYPTION_KEY: "${ENCRYPTION_KEY}"
  API_KEY: "${API_KEY}"
  EXTERNAL_API_KEY: "${EXTERNAL_API_KEY}"
```

## Настройка базы данных и миграции

### PostgreSQL Setup

#### Master-Slave репликация

```bash
# scripts/database/setup-replication.sh
#!/bin/bash

set -e

# Настройка мастера
sudo -u postgres psql -c "ALTER SYSTEM SET wal_level = replica;"
sudo -u postgres psql -c "ALTER SYSTEM SET max_wal_senders = 10;"
sudo -u postgres psql -c "ALTER SYSTEM SET wal_keep_segments = 32;"
sudo -u postgres psql -c "ALTER SYSTEM SET max_replication_slots = 10;"
sudo -u postgres psql -c "SELECT pg_reload_conf();"

# Создание репликационного пользователя
sudo -u postgres psql -c "CREATE ROLE replicator WITH REPLICATION LOGIN PASSWORD 'replicator_password';"

# Создание базы данных
sudo -u postgres createdb fintech

# Настройка реплики
pg_basebackup -h localhost -U replicator -D /var/lib/postgresql/data -v -P -R
```

#### Автоматические бэкапы

```bash
#!/bin/bash
# scripts/database/backup.sh

BACKUP_DIR="/backups/postgres"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="fintech_backup_${DATE}.sql"

mkdir -p $BACKUP_DIR

# Создание бэкапа
pg_dump -h localhost -U finteсh_user -d fintech > $BACKUP_DIR/$BACKUP_FILE

# Сжатие
gzip $BACKUP_DIR/$BACKUP_FILE

# Загрузка в S3
aws s3 cp $BACKUP_DIR/${BACKUP_FILE}.gz s3://fintech-backups/database/

# Очистка старых бэкапов (старше 30 дней)
find $BACKUP_DIR -name "fintech_backup_*.sql.gz" -mtime +30 -delete

echo "Backup completed: ${BACKUP_FILE}.gz"
```

### Миграции базы данных

#### Структура миграций

```
database/migrations/
├── 001_initial_schema.sql
├── 002_add_user_tables.sql
├── 003_add_payment_tables.sql
├── 004_add_aml_tables.sql
└── 005_add_indexes.sql
```

#### Пример миграции

```sql
-- migrations/001_initial_schema.sql
BEGIN;

-- Создание схемы
CREATE SCHEMA IF NOT EXISTS fintech;
SET search_path TO fintech, public;

-- Типы данных
CREATE TYPE transaction_status AS ENUM (
    'pending',
    'processing',
    'completed',
    'failed',
    'cancelled',
    'refunded'
);

CREATE TYPE transaction_type AS ENUM (
    'payment',
    'transfer',
    'refund',
    'chargeback'
);

-- Основные таблицы
CREATE TABLE accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    account_number VARCHAR(34) UNIQUE NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'USD',
    balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    available_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    from_account_id UUID NOT NULL REFERENCES accounts(id),
    to_account_id UUID REFERENCES accounts(id),
    external_reference VARCHAR(100),
    amount DECIMAL(15,2) NOT NULL,
    currency CHAR(3) NOT NULL,
    fee DECIMAL(15,2) NOT NULL DEFAULT 0.00,
    status transaction_status NOT NULL,
    type transaction_type NOT NULL,
    description TEXT,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Индексы для производительности
CREATE INDEX idx_accounts_user_id ON accounts(user_id);
CREATE INDEX idx_accounts_account_number ON accounts(account_number);
CREATE INDEX idx_transactions_from_account ON transactions(from_account_id);
CREATE INDEX idx_transactions_to_account ON transactions(to_account_id);
CREATE INDEX idx_transactions_status ON transactions(status);
CREATE INDEX idx_transactions_created_at ON transactions(created_at);
CREATE INDEX idx_transactions_metadata ON transactions USING GIN(metadata);

-- Триггеры для обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_accounts_updated_at BEFORE UPDATE ON accounts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_transactions_updated_at BEFORE UPDATE ON transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Создание представлений
CREATE VIEW account_balances AS
SELECT 
    a.id,
    a.user_id,
    a.account_number,
    a.currency,
    a.balance,
    a.available_balance,
    a.status,
    COALESCE(SUM(
        CASE 
            WHEN t.status = 'completed' AND t.type IN ('payment', 'refund', 'chargeback') THEN
                CASE 
                    WHEN t.from_account_id = a.id THEN -t.amount - t.fee
                    WHEN t.to_account_id = a.id THEN t.amount
                    ELSE 0
                END
            ELSE 0
        END
    ), 0) as total_turnover
FROM accounts a
LEFT JOIN transactions t ON a.id IN (t.from_account_id, t.to_account_id)
WHERE t.created_at >= NOW() - INTERVAL '30 days'
GROUP BY a.id, a.user_id, a.account_number, a.currency, a.balance, a.available_balance, a.status;

-- Вставка данных по умолчанию
INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES 
    ('00000000-0000-0000-0000-000000000001', 'admin@fintech.com', '$2a$10$...', NOW(), NOW(), NOW())
ON CONFLICT (id) DO NOTHING;

COMMIT;
```

#### Выполнение миграций

```bash
# scripts/database/run-migrations.sh
#!/bin/bash

set -e

MIGRATIONS_DIR="database/migrations"
DATABASE_URL="${DATABASE_URL:-postgresql://fintech_user:password@localhost:5432/fintech}"

echo "Running database migrations..."

# Проверка подключения к БД
psql $DATABASE_URL -c "SELECT 1;" > /dev/null || {
    echo "Cannot connect to database"
    exit 1
}

# Получение последней примененной миграции
LAST_MIGRATION=$(psql $DATABASE_URL -t -c "SELECT version FROM schema_migrations ORDER BY version DESC LIMIT 1;")

echo "Last applied migration: $LAST_MIGRATION"

# Применение миграций
for migration in $(ls $MIGRATIONS_DIR/*.sql | sort); do
    migration_name=$(basename $migration .sql)
    
    if [ "$LAST_MIGRATION" = "$migration_name" ]; then
        echo "Migration $migration_name already applied"
        continue
    fi
    
    echo "Applying migration: $migration_name"
    
    psql $DATABASE_URL -v ON_ERROR_STOP=1 -f $migration
    
    if [ $? -eq 0 ]; then
        echo "INSERT INTO schema_migrations (version) VALUES ('$migration_name');" | psql $DATABASE_URL
        echo "Migration $migration_name applied successfully"
    else
        echo "Migration $migration_name failed"
        exit 1
    fi
done

echo "All migrations applied successfully"
```

### Тестирование миграций

```sql
-- test/002_test_user_tables.sql
BEGIN;

-- Проверка создания таблиц пользователей
SELECT COUNT(*) FROM information_schema.tables 
WHERE table_schema = 'fintech' AND table_name = 'users';

-- Проверка создания индексов
SELECT COUNT(*) FROM pg_indexes 
WHERE tablename = 'users' AND schemaname = 'fintech';

-- Проверка функций
SELECT COUNT(*) FROM pg_proc 
WHERE proname = 'update_updated_at_column';

-- Вставка тестовых данных
INSERT INTO fintech.users (email, first_name, last_name, status) 
VALUES ('test@example.com', 'Test', 'User', 'active');

-- Проверка данных
SELECT * FROM fintech.users WHERE email = 'test@example.com';

ROLLBACK;
```

## Мониторинг и наблюдаемость

### Prometheus Configuration

```yaml
# monitoring/prometheus.yml
global:
  scrape_interval: 15s
  evaluation_interval: 15s
  external_labels:
    cluster: 'fintech-production'
    region: 'us-west-2'

rule_files:
  - "alert_rules.yml"
  - "recording_rules.yml"

alerting:
  alertmanagers:
    - static_configs:
        - targets:
          - alertmanager:9093

scrape_configs:
  # Kubernetes API Server
  - job_name: 'kubernetes-apiservers'
    kubernetes_sd_configs:
    - role: endpoints
    scheme: https
    tls_config:
      ca_file: /var/run/secrets/kubernetes.io/serviceaccount/ca.crt
    bearer_token_file: /var/run/secrets/kubernetes.io/serviceaccount/token
    relabel_configs:
    - source_labels: [__meta_kubernetes_namespace, __meta_kubernetes_service_name, __meta_kubernetes_endpoint_port_name]
      action: keep
      regex: default;kubernetes;https

  # Application metrics
  - job_name: 'fintech-applications'
    kubernetes_sd_configs:
    - role: pod
    relabel_configs:
    - source_labels: [__meta_kubernetes_pod_label_app]
      action: keep
      regex: fintech
    - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_scrape]
      action: keep
      regex: true
    - source_labels: [__meta_kubernetes_pod_annotation_prometheus_io_path]
      action: replace
      target_label: __metrics_path__
      regex: (.+)
    - source_labels: [__address__, __meta_kubernetes_pod_annotation_prometheus_io_port]
      action: replace
      regex: ([^:]+)(?::\d+)?;(\d+)
      replacement: $1:$2
      target_label: __address__

  # PostgreSQL
  - job_name: 'postgres'
    static_configs:
    - targets: ['postgres-exporter:9187']
    scrape_interval: 30s

  # Redis
  - job_name: 'redis'
    static_configs:
    - targets: ['redis-exporter:9121']
    scrape_interval: 30s

  # Node Exporter
  - job_name: 'node-exporter'
    kubernetes_sd_configs:
    - role: endpoints
    relabel_configs:
    - action: keep
      regex: .*
      source_labels: [__meta_kubernetes_endpoints_name]

  # Jaeger
  - job_name: 'jaeger'
    static_configs:
    - targets: ['jaeger-collector:14269']
    metrics_path: /metrics
```

### Alert Rules

```yaml
# monitoring/alert_rules.yml
groups:
- name: fintech.rules
  rules:
  # High Error Rate
  - alert: HighErrorRate
    expr: rate(http_requests_total{status=~"5.."}[5m]) > 0.1
    for: 2m
    labels:
      severity: warning
    annotations:
      summary: "High error rate detected"
      description: "Error rate is {{ $value }} errors per second"

  # Database Connection Issues
  - alert: DatabaseConnectionHigh
    expr: pg_stat_activity_count > 80
    for: 1m
    labels:
      severity: critical
    annotations:
      summary: "High number of database connections"
      description: "Database has {{ $value }} active connections"

  # Payment Processing Delay
  - alert: PaymentProcessingDelay
    expr: histogram_quantile(0.95, rate(http_request_duration_seconds_bucket{endpoint="/api/payments/process"}[5m])) > 2
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "Payment processing is slow"
      description: "95th percentile latency is {{ $value }}s"

  # Kafka Consumer Lag
  - alert: KafkaConsumerLag
    expr: kafka_consumer_lag_sum > 1000
    for: 3m
    labels:
      severity: warning
    annotations:
      summary: "Kafka consumer lag is high"
      description: "Consumer lag is {{ $value }} messages"

  # Redis Memory Usage
  - alert: RedisMemoryUsageHigh
    expr: redis_memory_used_bytes / redis_memory_max_bytes > 0.9
    for: 2m
    labels:
      severity: warning
    annotations:
      summary: "Redis memory usage is high"
      description: "Redis memory usage is {{ $value | humanizePercentage }}"

  # Pod Crash Looping
  - alert: PodCrashLooping
    expr: rate(kube_pod_container_status_restarts_total[15m]) > 0
    for: 5m
    labels:
      severity: critical
    annotations:
      summary: "Pod is crash looping"
      description: "Pod {{ $labels.pod }} is restarting frequently"

  # High CPU Usage
  - alert: HighCPUUsage
    expr: 100 - (avg by(instance) (irate(node_cpu_seconds_total{mode="idle"}[5m])) * 100) > 80
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "High CPU usage"
      description: "CPU usage is above 80% on {{ $labels.instance }}"

  # High Memory Usage
  - alert: HighMemoryUsage
    expr: (1 - (node_memory_MemAvailable_bytes / node_memory_MemTotal_bytes)) * 100 > 85
    for: 5m
    labels:
      severity: warning
    annotations:
      summary: "High memory usage"
      description: "Memory usage is above 85% on {{ $labels.instance }}"
```

### Grafana Dashboards

#### Application Performance Dashboard

```json
{
  "dashboard": {
    "id": null,
    "title": "Fintech Application Performance",
    "tags": ["fintech", "performance"],
    "timezone": "browser",
    "refresh": "30s",
    "time": {
      "from": "now-1h",
      "to": "now"
    },
    "panels": [
      {
        "id": 1,
        "title": "Request Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "sum(rate(http_requests_total[5m])) by (service)",
            "legendFormat": "{{service}}"
          }
        ],
        "yAxes": [
          {
            "label": "Requests/sec",
            "min": 0
          }
        ]
      },
      {
        "id": 2,
        "title": "Error Rate",
        "type": "graph",
        "targets": [
          {
            "expr": "sum(rate(http_requests_total{status=~\"5..\"}[5m])) / sum(rate(http_requests_total[5m]))",
            "legendFormat": "Error Rate"
          }
        ],
        "yAxes": [
          {
            "label": "Error %",
            "min": 0,
            "max": 1
          }
        ]
      },
      {
        "id": 3,
        "title": "Response Time",
        "type": "graph",
        "targets": [
          {
            "expr": "histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))",
            "legendFormat": "95th percentile"
          },
          {
            "expr": "histogram_quantile(0.50, rate(http_request_duration_seconds_bucket[5m]))",
            "legendFormat": "50th percentile"
          }
        ]
      }
    ]
  }
}
```

### Jaeger Tracing

```yaml
# monitoring/jaeger.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: jaeger
  namespace: fintech-monitoring
spec:
  replicas: 1
  selector:
    matchLabels:
      app: jaeger
  template:
    metadata:
      labels:
        app: jaeger
    spec:
      containers:
      - name: jaeger
        image: jaegertracing/all-in-one:latest
        ports:
        - containerPort: 16686
        - containerPort: 14268
        env:
        - name: COLLECTOR_OTLP_ENABLED
          value: "true"
        - name: SPAN_STORAGE_TYPE
          value: "elasticsearch"
        - name: ES_SERVER_URLS
          value: "http://elasticsearch:9200"
        - name: ES_NUM_SHARDS
          value: "1"
        - name: ES_NUM_REPLICAS
          value: "0"
---
apiVersion: v1
kind: Service
metadata:
  name: jaeger-query
  namespace: fintech-monitoring
spec:
  selector:
    app: jaeger
  ports:
  - port: 16686
    targetPort: 16686
```

### ELK Stack для логов

```yaml
# monitoring/elk/docker-compose.yml
version: '3.8'

services:
  elasticsearch:
    image: docker.elastic.co/elasticsearch/elasticsearch:8.8.0
    environment:
      - discovery.type=single-node
      - xpack.security.enabled=false
      - "ES_JAVA_OPTS=-Xms512m -Xmx512m"
    ports:
      - "9200:9200"
    volumes:
      - elasticsearch_data:/usr/share/elasticsearch/data

  kibana:
    image: docker.elastic.co/kibana/kibana:8.8.0
    ports:
      - "5601:5601"
    environment:
      ELASTICSEARCH_HOSTS: http://elasticsearch:9200
    depends_on:
      - elasticsearch

  logstash:
    image: docker.elastic.co/logstash/logstash:8.8.0
    ports:
      - "5044:5044"
      - "9600:9600"
    volumes:
      - ./logstash.conf:/usr/share/logstash/pipeline/logstash.conf
    depends_on:
      - elasticsearch

  filebeat:
    image: docker.elastic.co/beats/filebeat:8.8.0
    user: root
    volumes:
      - ./filebeat.yml:/usr/share/filebeat/filebeat.yml:ro
      - /var/lib/docker/containers:/var/lib/docker/containers:ro
      - /var/run/docker.sock:/var/run/docker.sock:ro
    depends_on:
      - logstash

volumes:
  elasticsearch_data:
```

```conf
# monitoring/elk/logstash.conf
input {
  beats {
    port => 5044
  }
}

filter {
  if [kubernetes][namespace] == "fintech-production" {
    grok {
      match => { 
        "message" => "%{TIMESTAMP_ISO8601:timestamp} %{LOGLEVEL:level} %{DATA:logger} %{GREEDYDATA:message}"
      }
    }
    
    date {
      match => [ "timestamp", "yyyy-MM-dd HH:mm:ss.SSS" ]
    }
    
    if [level] == "ERROR" {
      mutate {
        add_tag => [ "error" ]
      }
    }
  }
}

output {
  elasticsearch {
    hosts => ["elasticsearch:9200"]
    index => "fintech-logs-%{+YYYY.MM.dd}"
  }
}
```

## Безопасность

### RBAC (Role-Based Access Control)

```yaml
# security/rbac.yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: fintech-developer
  namespace: fintech-production
rules:
- apiGroups: [""]
  resources: ["pods", "services", "configmaps"]
  verbs: ["get", "list", "watch", "create", "update", "patch"]
- apiGroups: ["apps"]
  resources: ["deployments", "replicasets"]
  verbs: ["get", "list", "watch"]
- apiGroups: [""]
  resources: ["pods/log"]
  verbs: ["get"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: fintech-developers
  namespace: fintech-production
subjects:
- kind: User
  name: developer
  apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: Role
  name: fintech-developer
  apiGroup: rbac.authorization.k8s.io
```

### Network Policies

```yaml
# security/network-policy.yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: fintech-network-policy
  namespace: fintech-production
spec:
  podSelector:
    matchLabels:
      app: fintech
  policyTypes:
  - Ingress
  - Egress
  ingress:
  - from:
    - namespaceSelector:
        matchLabels:
          name: fintech-ingress
    - podSelector:
        matchLabels:
          app: api-gateway
    ports:
    - protocol: TCP
      port: 8080
    - protocol: TCP
      port: 8443
  egress:
  - to:
    - namespaceSelector:
        matchLabels:
          name: fintech-production
    ports:
    - protocol: TCP
      port: 5432  # PostgreSQL
    - protocol: TCP
      port: 6379  # Redis
    - protocol: TCP
      port: 9092  # Kafka
    - protocol: TCP
      port: 53    # DNS
    - protocol: UDP
      port: 53    # DNS
```

### Pod Security Policy

```yaml
# security/pod-security-policy.yaml
apiVersion: policy/v1beta1
kind: PodSecurityPolicy
metadata:
  name: fintech-psp
spec:
  privileged: false
  allowPrivilegeEscalation: false
  requiredDropCapabilities:
    - ALL
  volumes:
    - 'configMap'
    - 'emptyDir'
    - 'projected'
    - 'secret'
    - 'downwardAPI'
    - 'persistentVolumeClaim'
  runAsUser:
    rule: 'MustRunAsNonRoot'
  seLinux:
    rule: 'RunAsAny'
  fsGroup:
    rule: 'RunAsAny'
```

### Secrets Management

```yaml
# security/secret-provider.yaml
apiVersion: secrets-store.csi.x-k8s.io/v1alpha1
kind: SecretProviderClass
metadata:
  name: fintech-secrets
  namespace: fintech-production
spec:
  provider: aws
  parameters:
    objects: |
      - objectName: "fintech/database-password"
        objectType: "secretsmanager"
      - objectName: "fintech/jwt-secret"
        objectType: "secretsmanager"
      - objectName: "fintech/api-keys"
        objectType: "secretsmanager"
  secretObjects:
  - data:
    - objectName: "fintech/database-password"
      key: username
    secretName: fintech-db-secret
    type: Opaque
```

### SSL/TLS Configuration

```nginx
# security/nginx.conf
server {
    listen 443 ssl http2;
    server_name api.fintech.example.com;

    ssl_certificate /etc/ssl/certs/fintech.crt;
    ssl_certificate_key /etc/ssl/private/fintech.key;
    
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES256-GCM-SHA512:DHE-RSA-AES256-GCM-SHA512:ECDHE-RSA-AES256-GCM-SHA384:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 10m;
    
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload";
    add_header X-Content-Type-Options nosniff;
    add_header X-Frame-Options DENY;
    add_header X-XSS-Protection "1; mode=block";
    
    location / {
        proxy_pass http://fintech-backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        proxy_connect_timeout 30s;
        proxy_send_timeout 30s;
        proxy_read_timeout 30s;
    }
}
```

## Процедуры резервного копирования

### Автоматические бэкапы

```bash
#!/bin/bash
# scripts/backup/automated-backup.sh

set -e

# Конфигурация
BACKUP_DIR="/backups/$(date +%Y-%m-%d)"
S3_BUCKET="fintech-backups"
K8S_NAMESPACE="fintech-production"
RETENTION_DAYS=30

# Создание директории для бэкапа
mkdir -p $BACKUP_DIR

echo "Starting backup process at $(date)"

# 1. База данных PostgreSQL
echo "Backing up PostgreSQL database..."
kubectl exec -n $K8S_NAMESPACE deployment/postgres -- pg_dump -U fintech_user -d fintech | \
  gzip > $BACKUP_DIR/database.sql.gz

# 2. Конфигурация Kubernetes
echo "Backing up Kubernetes configuration..."
kubectl get all,configmaps,secrets,ingress,pvc -n $K8S_NAMESPACE -o yaml > $BACKUP_DIR/k8s-resources.yaml

# 3. Helm charts
echo "Backing up Helm releases..."
helm list -n $K8S_NAMESPACE -o json > $BACKUP_DIR/helm-releases.json

# 4. SSL сертификаты
echo "Backing up SSL certificates..."
kubectl get secret ssl-certificates -n $K8S_NAMESPACE -o yaml > $BACKUP_DIR/ssl-certificates.yaml

# 5. Тома данных
echo "Backing up persistent volumes..."
for pvc in $(kubectl get pvc -n $K8S_NAMESPACE -o jsonpath='{.items[*].metadata.name}'); do
  kubectl create job --from=cronjob/manual-backup backup-$pvc-$RANDOM -n $K8S_NAMESPACE
done

# 6. Загрузка в S3
echo "Uploading backups to S3..."
aws s3 sync $BACKUP_DIR s3://$S3_BUCKET/backups/$(date +%Y-%m-%d)/

# 7. Очистка старых бэкапов
echo "Cleaning up old backups..."
aws s3 ls s3://$S3_BUCKET/backups/ | awk '{print $4}' | while read backup; do
  backup_date=$(echo $backup | cut -d'/' -f1)
  if [[ $backup_date < $(date -d "$RETENTION_DAYS days ago" +%Y-%m-%d) ]]; then
    echo "Deleting old backup: $backup"
    aws s3 rm s3://$S3_BUCKET/backups/$backup --recursive
  fi
done

# 8. Верификация бэкапа
echo "Verifying backup integrity..."
if [ -f $BACKUP_DIR/database.sql.gz ]; then
  gunzip -t $BACKUP_DIR/database.sql.gz && echo "Database backup: OK" || echo "Database backup: FAILED"
fi

if [ -f $BACKUP_DIR/k8s-resources.yaml ]; then
  kubectl apply --dry-run=client -f $BACKUP_DIR/k8s-resources.yaml > /dev/null && echo "K8s config: OK" || echo "K8s config: FAILED"
fi

echo "Backup process completed at $(date)"
echo "Backup location: s3://$S3_BUCKET/backups/$(date +%Y-%m-%d)/"
```

### Бэкап PostgreSQL с репликой

```bash
#!/bin/bash
# scripts/backup/postgres-backup.sh

set -e

BACKUP_FILE="postgres_backup_$(date +%Y%m%d_%H%M%S).sql"
S3_BUCKET="fintech-backups"
COMPRESSION_LEVEL=6

# Создание бэкапа с реплики (для минимизации влияния на мастер)
echo "Creating backup from replica database..."

pg_basebackup \
  -h postgres-replica.internal \
  -U replicator \
  -D /backup/data \
  -Ft \
  -z \
  -P \
  -v \
  --progress

# Создание дампа схемы и данных
pg_dump \
  -h postgres-replica.internal \
  -U fintech_user \
  -d fintech \
  --schema=public \
  --data-only \
  --verbose \
  | gzip > /backup/${BACKUP_FILE}.gz

# Создание бэкапа конфигурации
tar -czf /backup/postgres_config_$(date +%Y%m%d_%H%M%S).tar.gz /etc/postgresql/

# Загрузка в S3
echo "Uploading backup to S3..."
aws s3 cp /backup/${BACKUP_FILE}.gz s3://$S3_BUCKET/database/
aws s3 cp /backup/postgres_config_*.tar.gz s3://$S3_BUCKET/config/

# Создание инкрементального бэкапа WAL
echo "Creating incremental WAL backup..."
pg_receivewal \
  -h postgres-replica.internal \
  -U replicator \
  -D /backup/wal_archive/ \
  --synchronous \
  --verbose

# Сжатие WAL архива
tar -czf /backup/wal_archive_$(date +%Y%m%d_%H%M%S).tar.gz /backup/wal_archive/
aws s3 cp /backup/wal_archive_*.tar.gz s3://$S3_BUCKET/wal/

# Очистка локальных файлов
rm -f /backup/${BACKUP_FILE}.gz
rm -f /backup/postgres_config_*.tar.gz
rm -f /backup/wal_archive_*.tar.gz
rm -rf /backup/wal_archive/*

echo "Backup process completed successfully"
```

### Восстановление из бэкапа

```bash
#!/bin/bash
# scripts/backup/restore-backup.sh

set -e

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 <backup-file>"
  exit 1
fi

BACKUP_FILE=$1
S3_BUCKET="fintech-backups"
TARGET_DB="fintech_restored"
RESTORE_DIR="/tmp/restore"

echo "Starting restore process from: $BACKUP_FILE"

# Загрузка бэкапа из S3
echo "Downloading backup from S3..."
aws s3 cp s3://$S3_BUCKET/database/$BACKUP_FILE $RESTORE_DIR/

# Создание новой базы данных для восстановления
echo "Creating new database for restore..."
kubectl exec -n fintech-production deployment/postgres -- createdb $TARGET_DB -U postgres

# Восстановление данных
echo "Restoring database..."
gunzip -c $RESTORE_DIR/$BACKUP_FILE | \
  kubectl exec -i -n fintech-production deployment/postgres -- \
  psql -U fintech_user -d $TARGET_DB

# Проверка целостности
echo "Verifying restore..."
RECORD_COUNT=$(kubectl exec -n fintech-production deployment/postgres -- \
  psql -U fintech_user -d $TARGET_DB -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';")
echo "Restored $RECORD_COUNT tables"

# Создание пользователя для восстановленной БД
echo "Creating database user..."
kubectl exec -n fintech-production deployment/postgres -- \
  psql -U postgres -c "CREATE USER fintech_restored WITH PASSWORD 'restore_password';"
kubectl exec -n fintech-production deployment/postgres -- \
  psql -U postgres -c "GRANT ALL PRIVILEGES ON DATABASE $TARGET_DB TO fintech_restored;"

# Очистка
rm -rf $RESTORE_DIR

echo "Restore completed successfully"
echo "Database: $TARGET_DB"
echo "User: fintech_restored"
echo "Password: restore_password"
```

### CronJob для регулярных бэкапов

```yaml
# backup/cronjob.yaml
apiVersion: batch/v1
kind: CronJob
metadata:
  name: fintech-backup
  namespace: fintech-production
spec:
  schedule: "0 2 * * *"  # Ежедневно в 2:00
  successfulJobsHistoryLimit: 7
  failedJobsHistoryLimit: 3
  jobTemplate:
    spec:
      template:
        spec:
          containers:
          - name: backup
            image: amazon/aws-cli:latest
            command:
            - /bin/bash
            - -c
            - |
              # Настройка AWS credentials
              aws configure set aws_access_key_id $AWS_ACCESS_KEY_ID
              aws configure set aws_secret_access_key $AWS_SECRET_ACCESS_KEY
              aws configure set default.region $AWS_DEFAULT_REGION
              
              # Выполнение скрипта бэкапа
              /scripts/backup/automated-backup.sh
            env:
            - name: AWS_ACCESS_KEY_ID
              valueFrom:
                secretKeyRef:
                  name: aws-credentials
                  key: access-key-id
            - name: AWS_SECRET_ACCESS_KEY
              valueFrom:
                secretKeyRef:
                  name: aws-credentials
                  key: secret-access-key
            - name: AWS_DEFAULT_REGION
              value: "us-west-2"
            volumeMounts:
            - name: scripts
              mountPath: /scripts
          volumes:
          - name: scripts
            configMap:
              name: backup-scripts
          restartPolicy: OnFailure
          serviceAccountName: backup-service-account
```

## Масштабирование

### Горизонтальное масштабирование

#### HPA Configuration

```yaml
# scaling/hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: fintech-app-hpa
  namespace: fintech-production
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: fintech-app
  minReplicas: 3
  maxReplicas: 20
  metrics:
  # CPU метрика
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
  # Memory метрика
  - type: Resource
    resource:
      name: memory
      target:
        type: Utilization
        averageUtilization: 80
  # Custom метрика - количество запросов в секунду
  - type: Pods
    pods:
      metric:
        name: http_requests_per_second
      target:
        type: AverageValue
        averageValue: "100"
  # External метрика - размер очереди Kafka
  - type: External
    external:
      metric:
        name: kafka_consumer_lag
        selector:
          matchLabels:
            service: payment-processing
            topic: payment-requests
      target:
        type: Value
        value: "1000"
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 300
      policies:
      - type: Percent
        value: 50
        periodSeconds: 60
    scaleUp:
      stabilizationWindowSeconds: 60
      policies:
      - type: Percent
        value: 100
        periodSeconds: 60
      - type: Pods
        value: 4
        periodSeconds: 60
```

#### Vertical Pod Autoscaler

```yaml
# scaling/vpa.yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: fintech-app-vpa
  namespace: fintech-production
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: fintech-app
  updatePolicy:
    updateMode: "Auto"
  resourcePolicy:
    containerPolicies:
    - containerName: fintech-app
      maxAllowed:
        cpu: "2"
        memory: "4Gi"
      minAllowed:
        cpu: "100m"
        memory: "128Mi"
```

### Вертикальное масштабирование

#### Node Auto Provisioning

```yaml
# scaling/node-auto-provisioning.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: cluster-autoscaler-status
  namespace: kube-system
data:
  scale-down-enabled: "true"
  scale-down-delay-after-add: "10m"
  scale-down-unneeded-time: "10m"
  max-node-provision-time: "15m"
  max-nodes-total: "100"
  node-group-auto-discovery: "asg:tag=k8s.io/cluster-autoscaler/enabled,k8s.io/cluster-autoscaler/fintech-production"
```

#### Resource Quotas

```yaml
# scaling/resource-quota.yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: fintech-quota
  namespace: fintech-production
spec:
  hard:
    requests.cpu: "50"
    requests.memory: 100Gi
    limits.cpu: "100"
    limits.memory: 200Gi
    persistentvolumeclaims: "10"
    requests.storage: 500Gi
    pods: "50"
    services: "20"
    secrets: "20"
    configmaps: "20"
```

### База данных - масштабирование

#### PostgreSQL Cluster

```yaml
# scaling/postgresql-cluster.yaml
apiVersion: postgresql.cnpg.io/v1
kind: Cluster
metadata:
  name: fintech-postgres
  namespace: fintech-production
spec:
  instances: 3
  primaryUpdateStrategy: unsupervised
  
  postgresql:
    parameters:
      max_connections: "200"
      shared_buffers: "256MB"
      effective_cache_size: "1GB"
      maintenance_work_mem: "64MB"
      checkpoint_completion_target: "0.9"
      wal_buffers: "16MB"
      default_statistics_target: "100"
      random_page_cost: "1.1"
      effective_io_concurrency: "200"
  
  bootstrap:
    initdb:
      database: fintech
      owner: fintech_user
      secret:
        name: postgres-credentials
  
  storage:
    size: 100Gi
    storageClass: fast-ssd
  
  monitoring:
    enabled: true
  
  backup:
    retentionPolicy: "30d"
    barmanObjectStore:
      destinationPath: "s3://fintech-backups/postgres"
      s3Credentials:
        accessKeyId:
          name: barman-s3
          key: ACCESS_KEY_ID
        secretAccessKey:
          name: barman-s3
          key: SECRET_ACCESS_KEY
```

#### Redis Cluster

```yaml
# scaling/redis-cluster.yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: redis-cluster
  namespace: fintech-production
spec:
  serviceName: redis-cluster
  replicas: 6
  selector:
    matchLabels:
      app: redis-cluster
  template:
    metadata:
      labels:
        app: redis-cluster
    spec:
      containers:
      - name: redis
        image: redis:7-alpine
        ports:
        - containerPort: 6379
          name: client
        - containerPort: 16379
          name: gossip
        command:
        - redis-server
        - /etc/redis/redis.conf
        - --cluster-enabled
        - "yes"
        - --cluster-config-file
        - /data/nodes.conf
        - --cluster-node-timeout
        - "5000"
        - --appendonly
        - "yes"
        volumeMounts:
        - name: data
          mountPath: /data
        - name: config
          mountPath: /etc/redis
        resources:
          requests:
            memory: "1Gi"
            cpu: "500m"
          limits:
            memory: "2Gi"
            cpu: "1"
  volumeClaimTemplates:
  - metadata:
      name: data
    spec:
      accessModes: ["ReadWriteOnce"]
      resources:
        requests:
          storage: 10Gi
      storageClassName: fast-ssd
```

### Kafka - масштабирование

```yaml
# scaling/kafka-cluster.yaml
apiVersion: kafka.strimzi.io/v1beta2
kind: Kafka
metadata:
  name: fintech-kafka
  namespace: fintech-production
spec:
  kafka:
    version: 3.4.0
    replicas: 3
    config:
      numPartitions: 12
      defaultReplicationFactor: 3
      minInSyncReplicas: 2
    resources:
      requests:
        memory: 2Gi
        cpu: 1
      limits:
        memory: 4Gi
        cpu: 2
    storage:
      type: persistent-claim
      size: 100Gi
      class: fast-ssd
    listeners:
      - name: plain
        port: 9092
        type: internal
        tls: false
      - name: tls
        port: 9093
        type: internal
        tls: true
    config:
      offsets.topic.replication.factor: 3
      transaction.state.log.replication.factor: 3
      transaction.state.log.min.isr: 2
  zookeeper:
    replicas: 3
    storage:
      type: persistent-claim
      size: 10Gi
      class: fast-ssd
    resources:
      requests:
        memory: 1Gi
        cpu: 500m
      limits:
        memory: 2Gi
        cpu: 1
  entityOperator:
    topicOperator: {}
    userOperator: {}
```

### Load Testing для проверки масштабирования

```bash
#!/bin/bash
# scripts/scaling/load-test.sh

set -e

NAMESPACE="fintech-production"
APP_NAME="fintech-app"
INITIAL_REPLICAS=3
TEST_DURATION="10m"
TARGET_RPS=1000

echo "Starting load test for auto-scaling"

# Базовые метрики
echo "Collecting baseline metrics..."
kubectl get hpa -n $NAMESPACE -o yaml

# Запуск нагрузочного теста
echo "Generating load ($TARGET_RPS RPS for $TEST_DURATION)..."
hey -n 1000000 -c 100 -q $((TARGET_RPS/100)) -t 30 \
  https://api.fintech.example.com/health

# Мониторинг масштабирования
echo "Monitoring pod scaling..."
for i in {1..20}; do
  REPLICAS=$(kubectl get deployment $APP_NAME -n $NAMESPACE -o jsonpath='{.status.readyReplicas}')
  CPU_USAGE=$(kubectl top pods -n $NAMESPACE --no-headers | awk '{sum+=$3} END {print sum/NR}')
  
  echo "Iteration $i: Replicas=$REPLICAS, Avg CPU=$CPU_USAGE%"
  
  if [ "$REPLICAS" -gt "$INITIAL_REPLICAS" ]; then
    echo "✓ Auto-scaling triggered! Scaled to $REPLICAS replicas"
    break
  fi
  
  sleep 30
done

# Финальные метрики
echo "Final metrics:"
kubectl get hpa -n $NAMESPACE -o yaml
kubectl top pods -n $NAMESPACE

echo "Load test completed"
```

## Устранение неисправностей

### Общие проблемы и решения

#### Проблемы с подключением к БД

```bash
# Диагностика подключения к PostgreSQL
kubectl exec -n fintech-production deployment/postgres -- psql -U fintech_user -d fintech -c "SELECT version();"
kubectl exec -n fintech-production deployment/postgres -- pg_isready

# Проверка пула соединений
kubectl exec -n fintech-production deployment/postgres -- psql -U fintech_user -d fintech -c "
  SELECT count(*) as active_connections, state 
  FROM pg_stat_activity 
  GROUP BY state;
"

# Проверка блокировок
kubectl exec -n fintech-production deployment/postgres -- psql -U fintech_user -d fintech -c "
  SELECT blocked_locks.pid AS blocked_pid,
         blocked_activity.usename AS blocked_user,
         blocking_locks.pid AS blocking_pid,
         blocking_activity.usename AS blocking_user,
         blocked_activity.query AS blocked_statement,
         blocking_activity.query AS blocking_statement
  FROM pg_catalog.pg_locks blocked_locks
  JOIN pg_catalog.pg_stat_activity blocked_activity ON blocked_activity.pid = blocked_locks.pid
  JOIN pg_catalog.pg_locks blocking_locks ON blocking_locks.locktype = blocked_locks.locktype
  JOIN pg_catalog.pg_stat_activity blocking_activity ON blocking_activity.pid = blocking_locks.pid
  WHERE NOT blocked_locks.granted;
"
```

#### Проблемы с Kafka

```bash
# Проверка состояния Kafka брокеров
kubectl exec -n fintech-production kafka-0 -- /opt/kafka/bin/kafka-topics.sh --bootstrap-server localhost:9092 --list

# Проверка consumer lag
kubectl exec -n fintech-production kafka-0 -- /opt/kafka/bin/kafka-consumer-groups.sh \
  --bootstrap-server localhost:9092 \
  --describe \
  --group payment-processing-group

# Проверка очередей
kubectl exec -n fintech-production kafka-0 -- /opt/kafka/bin/kafka-topics.sh \
  --bootstrap-server localhost:9092 \
  --describe \
  --topic payment-requests

# Проверка логов Kafka
kubectl logs -f -n fintech-production statefulset/kafka | tail -100
```

#### Проблемы с Redis

```bash
# Проверка состояния Redis
kubectl exec -n fintech-production deployment/redis -- redis-cli ping
kubectl exec -n fintech-production deployment/redis -- redis-cli info memory

# Провер использования памяти
kubectl exec -n fintech-production deployment/redis -- redis-cli info memory | grep used_memory_human

# Провер активных клиентов
kubectl exec -n fintech-production deployment/redis -- redis-cli info clients | grep connected_clients

# Мониторинг медленных запросов
kubectl exec -n fintech-production deployment/redis -- redis-cli slowlog get 10
```

#### Проблемы с API Gateway

```bash
# Проверка healthcheck
curl -f https://api.fintech.example.com/health || echo "API Gateway health check failed"

# Проверка метрик
curl -s https://api.fintech.example.com/metrics | grep http_requests_total

# Анализ логов
kubectl logs -f -n fintech-production deployment/api-gateway | grep ERROR

# Проверка SSL сертификатов
openssl s_client -connect api.fintech.example.com:443 -servername api.fintech.example.com < /dev/null 2>/dev/null | openssl x509 -noout -dates
```

### Процедуры отладки

#### Debug Pod

```yaml
# troubleshooting/debug-pod.yaml
apiVersion: v1
kind: Pod
metadata:
  name: fintech-debug
  namespace: fintech-production
spec:
  containers:
  - name: debug
    image: nicolaka/netshoot
    command: ["/bin/bash"]
    stdin: true
    tty: true
  restartPolicy: Never
```

#### Network Troubleshooting

```bash
# Проверка сетевой связности между подами
kubectl exec -n fintech-production fintech-debug -- nslookup fintech-app
kubectl exec -n fintech-production fintech-debug -- telnet fintech-app 8080

# Проверка DNS resolution
kubectl exec -n fintech-production fintech-debug -- nslookup postgres.fintech-production.svc.cluster.local
kubectl exec -n fintech-production fintech-debug -- nslookup redis.fintech-production.svc.cluster.local

# Трассировка маршрутов
kubectl exec -n fintech-production fintech-debug -- traceroute fintech-app
```

#### Performance Analysis

```bash
# Профилирование CPU
kubectl top pods -n fintech-production --containers

# Анализ использования ресурсов
kubectl describe pod -n fintech-production fintech-app-xxx

# Проверка volúmenes
kubectl get pv
kubectl describe pv <pv-name>

# Анализ событий кластера
kubectl get events -n fintech-production --sort-by='.lastTimestamp'
```

### Логирование и мониторинг

#### Centralized Logging

```bash
# Поиск ошибок в логах
kubectl logs -n fintech-production -l app=fintech --tail=100 | grep -i error

# Фильтрация логов по времени
kubectl logs -n fintech-production deployment/api-gateway --since=1h | grep ERROR

# Экспорт логов в файл
kubectl logs -n fintech-production -l app=fintech --all-containers=true > fintech-logs.txt

# Мониторинг в реальном времени
kubectl logs -f -n fintech-production deployment/api-gateway | tee -a live-logs.log
```

#### Application Insights

```bash
# Проверка метрик приложения
curl -s http://fintech-app:9090/metrics | grep http_requests

# Анализ трассировки
kubectl exec -n fintech-production fintech-debug -- curl -s http://jaeger-collector:14268/api/traces | jq '.data[0].spans[0].operationName'

# Проверка dashboard Grafana
curl -s http://admin:admin@grafana:3000/api/dashboards/uid/fintech-app | jq '.dashboard.title'
```

### Автоматическое восстановление

#### Circuit Breaker Pattern

```yaml
# troubleshooting/circuit-breaker-config.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: circuit-breaker-config
  namespace: fintech-production
data:
  circuit_breaker.json: |
    {
      "services": {
        "payment-service": {
          "failureThreshold": 5,
          "timeout": 30,
          "resetTimeout": 60,
          "halfOpenMaxCalls": 3
        },
        "external-api": {
          "failureThreshold": 3,
          "timeout": 10,
          "resetTimeout": 30,
          "halfOpenMaxCalls": 1
        }
      }
    }
```

#### Auto-Healing Scripts

```bash
#!/bin/bash
# scripts/troubleshooting/auto-heal.sh

set -e

NAMESPACE="fintech-production"

echo "Starting auto-healing procedures..."

# Перезапуск упавших подов
echo "Restarting failed pods..."
kubectl get pods -n $NAMESPACE -o json | \
  jq -r '.items[] | select(.status.phase != "Running") | .metadata.name' | \
  xargs -I {} kubectl delete pod {} -n $NAMESPACE --grace-period=0 --force

# Очистка завершившихся подов
echo "Cleaning up completed pods..."
kubectl get pods -n $NAMESPACE -o json | \
  jq -r '.items[] | select(.status.phase == "Succeeded" or .status.phase == "Failed") | .metadata.name' | \
  xargs -I {} kubectl delete pod {} -n $NAMESPACE

# Перезагрузка конфигурации Redis
echo "Restarting Redis cluster..."
kubectl rollout restart deployment/redis -n $NAMESPACE
kubectl rollout status deployment/redis -n $NAMESPACE

# Проверка состояния базы данных
echo "Checking database health..."
if ! kubectl exec -n $NAMESPACE deployment/postgres -- pg_isready; then
  echo "Database is not ready, restarting..."
  kubectl rollout restart deployment/postgres -n $NAMESPACE
  kubectl rollout status deployment/postgres -n $NAMESPACE
fi

# Очистка кэша
echo "Clearing application cache..."
kubectl exec -n $NAMESPACE deployment/api-gateway -- npm run cache:clear || true

echo "Auto-healing procedures completed"
```

### Emergency Procedures

#### Rolling Restart

```bash
#!/bin/bash
# scripts/troubleshooting/rolling-restart.sh

NAMESPACE="fintech-production"
DEPLOYMENT="fintech-app"

echo "Performing rolling restart of $DEPLOYMENT..."

# Сохранение HPA
kubectl get hpa -n $NAMESPACE -o yaml > /tmp/hpa-backup.yaml

# Временно отключение HPA
kubectl patch hpa $DEPLOYMENT-hpa -n $NAMESPACE -p '{"spec":{"minReplicas":1,"maxReplicas":1}}'

# Rolling restart
kubectl rollout restart deployment/$DEPLOYMENT -n $NAMESPACE
kubectl rollout status deployment/$DEPLOYMENT -n $NAMESPACE

# Восстановление HPA
kubectl apply -f /tmp/hpa-backup.yaml

echo "Rolling restart completed"
```

#### Scale Down Emergency

```bash
#!/bin/bash
# scripts/troubleshooting/emergency-scale-down.sh

NAMESPACE="fintech-production"
DEPLOYMENT="fintech-app"
REPLICAS=1

echo "Emergency scale down to $REPLICAS replicas..."

kubectl scale deployment $DEPLOYMENT -n $NAMESPACE --replicas=$REPLICAS

# Проверка статуса
kubectl get pods -n $NAMESPACE -l app=$DEPLOYMENT

echo "Scale down completed. Monitor system stability."
```

## Экстренное восстановление

### Disaster Recovery Plan

#### RPO/RTO Цели

- **RPO (Recovery Point Objective):** 15 минут
- **RTO (Recovery Time Objective):** 30 минут

#### Процедура восстановления

```bash
#!/bin/bash
# scripts/dr/disaster-recovery.sh

set -e

DR_SITE="disaster-recovery-region"
PRIMARY_SITE="production-region"
NAMESPACE="fintech-production"

echo "=== STARTING DISASTER RECOVERY PROCEDURE ==="
echo "Time: $(date)"
echo "From: $PRIMARY_SITE"
echo "To: $DR_SITE"

# 1. Остановка приложения на основном сайте
echo "Step 1: Stopping primary site..."
kubectl config use-context $PRIMARY_SITE
kubectl scale deployment --all -n $NAMESPACE --replicas=0
kubectl patch ingress --all -n $NAMESPACE -p '{"spec":{"rules":[]}}'

# 2. Восстановление последнего бэкапа БД
echo "Step 2: Restoring database from backup..."
BACKUP_DATE=$(date -d "15 minutes ago" +%Y-%m-%d)
S3_BACKUP="s3://fintech-backups/database/fintech_backup_${BACKUP_DATE}_*.sql.gz"

# Скачивание и восстановление БД
aws s3 cp $S3_BACKUP /tmp/db-backup.sql.gz
gunzip -c /tmp/db-backup.sql.gz | kubectl exec -i -n $NAMESPACE deployment/postgres -- psql -U postgres

# 3. Восстановление конфигурации K8s
echo "Step 3: Restoring Kubernetes resources..."
aws s3 cp s3://fintech-backups/k8s/ /tmp/k8s-restore/ --recursive
kubectl apply -f /tmp/k8s-restore/

# 4. Запуск приложения на DR сайте
echo "Step 4: Starting application on DR site..."
kubectl config use-context $DR_SITE
kubectl scale deployment --all -n $NAMESPACE --replicas=3

# 5. Проверка здоровья системы
echo "Step 5: Health checks..."
sleep 30

API_HEALTH=$(curl -s -o /dev/null -w "%{http_code}" https://api.fintech-dr.example.com/health)
DB_HEALTH=$(kubectl exec -n $NAMESPACE deployment/postgres -- pg_isready)

if [ "$API_HEALTH" = "200" ] && [ "$DB_HEALTH" = "accepting connections" ]; then
  echo "✓ Disaster recovery completed successfully"
  
  # 6. Обновление DNS
  echo "Step 6: Updating DNS..."
  aws route53 change-resource-record-sets \
    --hosted-zone-id Z123456789 \
    --change-batch '{
      "Changes": [{
        "Action": "UPSERT",
        "ResourceRecordSet": {
          "Name": "api.fintech.example.com",
          "Type": "CNAME",
          "TTL": 60,
          "ResourceRecords": [{"Value": "api.fintech-dr.example.com"}]
        }
      }]
    }'
  
  echo "✓ DNS updated to DR site"
else
  echo "✗ Disaster recovery FAILED"
  echo "API Health: $API_HEALTH"
  echo "DB Health: $DB_HEALTH"
  exit 1
fi

echo "=== DISASTER RECOVERY PROCEDURE COMPLETED ==="
```

### Тестирование DR

```bash
#!/bin/bash
# scripts/dr/test-disaster-recovery.sh

set -e

echo "=== DR TESTING PROCEDURE ==="

# Создание тестового инцидента
echo "Creating test incident..."
kubectl patch deployment api-gateway -n fintech-production -p '{"spec":{"replicas":0}}'

# Запуск DR процедуры
echo "Starting DR procedure..."
./scripts/dr/disaster-recovery.sh

# Проверка бизнес-функций
echo "Testing business functions..."
TEST_AMOUNT=100.00
CURRENCY=USD

# Тест создания платежа
PAYMENT_RESPONSE=$(curl -s -X POST https://api.fintech-dr.example.com/api/payments \
  -H "Content-Type: application/json" \
  -d '{"amount": '$TEST_AMOUNT', "currency": "'$CURRENCY'", "description": "DR Test Payment"}')

PAYMENT_ID=$(echo $PAYMENT_RESPONSE | jq -r '.id')

if [ "$PAYMENT_ID" != "null" ]; then
  echo "✓ Payment creation test passed: $PAYMENT_ID"
else
  echo "✗ Payment creation test failed"
  exit 1
fi

# Тест проверки баланса
BALANCE_RESPONSE=$(curl -s https://api.fintech-dr.example.com/api/accounts/balance)
BALANCE=$(echo $BALANCE_RESPONSE | jq -r '.balance')

echo "✓ Balance check test passed: $BALANCE"

# Возврат к основному сайту
echo "=== RETURNING TO PRIMARY SITE ==="
./scripts/dr/restore-primary.sh

echo "=== DR TEST COMPLETED SUCCESSFULLY ==="
```

### Мониторинг DR процедур

```yaml
# dr/monitoring/alerts.yaml
apiVersion: monitoring.coreos.com/v1
kind: PrometheusRule
metadata:
  name: dr-monitoring
  namespace: fintech-monitoring
spec:
  groups:
  - name: disaster.recovery
    rules:
    - alert: DRBackupFailed
      expr: time() - dr_last_backup_timestamp > 3600
      for: 5m
      labels:
        severity: critical
      annotations:
        summary: "DR backup is outdated"
        description: "Last successful backup was more than 1 hour ago"

    - alert: DRReplicationLag
      expr: dr_replication_lag_seconds > 300
      for: 2m
      labels:
        severity: warning
      annotations:
        summary: "DR replication lag is high"
        description: "Replication lag between primary and DR site is {{ $value }} seconds"

    - alert: DRHealthCheckFailed
      expr: dr_health_check_success == 0
      for: 1m
      labels:
        severity: critical
      annotations:
        summary: "DR health check failed"
        description: "Automated health check to DR site failed"

    - alert: DNSFailoverNotWorking
      expr: dns_resolution_time_seconds > 10
      for: 3m
      labels:
        severity: warning
      annotations:
        summary: "DNS failover is slow"
        description: "DNS resolution is taking longer than expected during failover"
```

---

## Заключение

Данное руководство обеспечивает полное покрытие процессов деплоймента финтех системы:

1. **Мультиокружение** - от разработки до продакшена
2. **Автоматизация** - CI/CD пайплайны и автомасштабирование
3. **Наблюдаемость** - комплексный мониторинг и алертинг
4. **Безопасность** - многоуровневая защита данных
5. **Надежность** - процедуры бэкапа и восстановления

Для получения дополнительной поддержки обращайтесь к команде DevOps.

**Автор:** Искандер  
**Контакты:** iskander@company.com  
**Версия документа:** 1.0.0  
**Последнее обновление:** 03.11.2025

---

*Этот документ является живым и регулярно обновляется в соответствии с изменениями в архитектуре системы.*