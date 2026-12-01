# CDC Monitoring Platform

A Docker Compose-based Change Data Capture (CDC) monitoring platform. MySQL changes are captured by Debezium, streamed through Kafka, processed by a Node.js consumer, and monitored with Prometheus and Grafana. CDC logs are collected by Fluent Bit and stored in Elasticsearch.

## Architecture

```text
MySQL
  └─ Debezium / Kafka Connect
       └─ Kafka
            └─ Node.js Consumer
                 ├─ Prometheus metrics
                 └─ JSON logs → Fluent Bit → Elasticsearch → Grafana
```

## Requirements

- Docker
- Docker Compose (v2)

## Setup and Run

1. Clone the repository:

   ```bash
   git clone https://github.com/noa1608/cdc-monitoring-platform.git
   cd cdc-monitoring-platform
   ```

2. Create your local environment file from the example and configure the values:

   ```bash
   cp .env.example .env
   ```

3. Build and start the platform:

   ```bash
   docker compose up --build
   ```

Docker Compose starts the services, initializes MySQL with the schema and seed data, and registers the Debezium connector.

## Access the Monitoring Tools

| Service | URL |
|---|---|
| Grafana | http://localhost:3000 |
| Prometheus | http://localhost:9090 |
| Elasticsearch | http://localhost:9200 |

The CDC dashboard is provisioned automatically in Grafana.

## Verify CDC

Insert, update, or delete a row in one of the monitored MySQL tables (`customers`, `products`, or `orders`). The change should be captured by Debezium, published to Kafka, and processed by the consumer.

- Consumer metrics: http://localhost:65530/metrics
- Consumer logs: `docker compose logs -f consumer`

## Stop the Platform

Stop the containers:

```bash
docker compose down
```

To remove containers and volumes (including persisted data), run:

```bash
docker compose down -v
```

> **Warning:** `docker compose down -v` deletes persisted data.
