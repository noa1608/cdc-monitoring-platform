# CDC Monitoring Platform

A Docker Compose demo environment for MySQL change data capture using Debezium, Kafka, a Node.js consumer, Fluent Bit, Elasticsearch, Prometheus, and Grafana.

## Architecture

MySQL row changes are written to the binary log. Debezium's MySQL connector runs inside Kafka Connect and publishes change events to Kafka topics. The Node.js consumer processes events, emits structured JSON logs, and exposes Prometheus metrics. Fluent Bit tails the consumer log file and ships events to Elasticsearch. Grafana is provisioned with Prometheus and Elasticsearch datasources and a dashboard.

## Prerequisites
- Docker Engine
- Docker Compose v2

## Run

```bash
cp .env.example .env
docker compose up --build
```

The sample `.env` values are for local development only. Change them before exposing services beyond your local machine. The Debezium connector-init service substitutes `MYSQL_PASSWORD` into its connector configuration at startup.

To stop:

```bash
docker compose down
```
To remove persisted data as well:

```bash
docker compose down -v
```

## Services / URLs
- MySQL: localhost:3306 (database `inventory`, user `debezium`)
- Kafka: localhost:9092
- Kafka Connect REST: http://localhost:8083
- Consumer metrics: http://localhost:65530/metrics
- Consumer health: http://localhost:65530/health
- Prometheus: http://localhost:9090
- Elasticsearch: http://localhost:9200
- Grafana: http://localhost:3000 (admin/admin)

## Test CDC

```bash
docker compose exec mysql mysql -udebezium -pdbzpass inventory -e "INSERT INTO products(name,price,stock) VALUES('Test Product',10.99,4);"
docker compose exec mysql mysql -udebezium -pdbzpass inventory -e "UPDATE products SET stock=3 WHERE name='Test Product';"
docker compose exec mysql mysql -udebezium -pdbzpass inventory -e "DELETE FROM products WHERE name='Test Product';"
```

Then inspect the consumer logs:

```bash
docker compose logs -f consumer
```

## Connector status

```bash
curl http://localhost:8083/connectors
curl http://localhost:8083/connectors/mysql-cdc/status
```

## Metrics

The consumer exposes `cdc_events_total` with `table` and `operation` labels. Prometheus scrapes the consumer at `/metrics` on port 65530. The Grafana pie chart uses:

```promql
sum by (operation) (increase(cdc_events_total[1h]))
```

## Notes

- This project is intended as a local interview/demo stack, not a production deployment. Services are exposed on host ports for convenience and Elasticsearch security is disabled.
- MySQL initialization SQL grants the Debezium user global replication privileges required for binlog access.
- CDC connector registration is attempted automatically by the `connector-init` service.
- MySQL init scripts only run when the data directory is first initialized. If you change init SQL and need a clean reset, run `docker compose down -v` before starting again. This deletes local persisted data.
- This is a local development/demo configuration; passwords and exposed ports should be hardened for production.
