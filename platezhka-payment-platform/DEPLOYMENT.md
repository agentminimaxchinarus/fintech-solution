# Platezhka Deployment

## Local Development
pnpm install
pnpm db:push
pnpm dev

## Docker
docker build -t platezhka:latest .
docker run -p 3000:3000 platezhka:latest
docker-compose up -d

## Kubernetes
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/hpa.yaml

## Monitoring
- Prometheus: 9090
- Grafana: 3001
- Elasticsearch: 9200
- Kibana: 5601

## Backup
- Daily backups
- 30-day retention
- Point-in-time recovery
- RTO < 15 min
