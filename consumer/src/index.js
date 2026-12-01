const { Kafka } = require('kafkajs');
const promClient = require('prom-client');
const fs = require('fs');

const brokers = (process.env.KAFKA_BROKERS || 'kafka:9092').split(',');
const groupId = process.env.KAFKA_GROUP_ID || 'cdc-events-consumer';
const topicPrefix = process.env.KAFKA_TOPIC_PREFIX || 'inventory';
const tables = (process.env.CDC_TABLES || 'customers,products,orders').split(',').map((t) => t.trim()).filter(Boolean);
const port = Number(process.env.METRICS_PORT || 65530);
const logFile = process.env.LOG_FILE || '/logs/cdc-events.log';


const register = new promClient.Registry();
promClient.collectDefaultMetrics({ register });
const eventsCounter = new promClient.Counter({
  name: 'cdc_events_total',
  help: 'Total CDC events processed',
  labelNames: ['table', 'operation'],
  registers: [register]
});

const kafka = new Kafka({ clientId: 'cdc-node-consumer', brokers });
const consumer = kafka.consumer({ groupId });


function writeLog(event) {
  const line = JSON.stringify(event);
  console.log(line);
  try { fs.appendFileSync(logFile, line + '\n'); } catch (err) {
    console.error(JSON.stringify({ level: 'error', message: 'Unable to write log file', error: err.message }));
  }
}


function operationName(op) {
  return ({ c: 'insert', u: 'update', d: 'delete', r: 'snapshot' })[op] || 'unknown';
}


async function run() {
  await consumer.connect();
  for (const tableName of tables) {
    await consumer.subscribe({ topic: `${topicPrefix}.inventory.${tableName}`, fromBeginning: true });
  }
  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      let payload;
      try { payload = JSON.parse(message.value.toString()); } catch (err) {
        writeLog({ level: 'error', message: 'Invalid JSON message', topic, partition, error: err.message });
        return;
      }
      const change = payload && payload.payload ? payload.payload : payload;
      const source = change && change.source ? change.source : {};
      const op = change && change.op ? change.op : 'unknown';
      const table = source.table || topic.split('.').pop() || 'unknown';
      const operation = operationName(op);
      const event = {
        timestamp: new Date().toISOString(),
        level: 'info',
        message: `CDC ${operation} on ${table}`,
        event_type: 'cdc',
        database: source.db || 'unknown',
        table,
        operation,
        topic,
        partition,
        offset: message.offset,
        before: change.before ?? null,
        after: change.after ?? null
      };
      if (['insert', 'update', 'delete'].includes(operation)) eventsCounter.inc({ table, operation });
      writeLog(event);
    }
  });
}


const server = require('http').createServer(async (req, res) => {
  if (req.url === '/metrics') {
    res.setHeader('Content-Type', register.contentType);
    res.end(await register.metrics());
  } else if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
  } else {
    res.writeHead(404); res.end('Not found');
  }
});
server.listen(port, '0.0.0.0', () => console.log(JSON.stringify({ level: 'info', message: 'Metrics server listening', port })));
run().catch(err => {
  console.error(JSON.stringify({ level: 'error', message: 'Consumer failed', error: err.message, stack: err.stack }));
  process.exit(1);
});
async function shutdown(signal) {
  writeLog({ level: 'info', message: `Received ${signal}; shutting down` });
  try { await consumer.disconnect(); } catch (err) { console.error(JSON.stringify({ level: 'error', message: 'Consumer disconnect failed', error: err.message })); }
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

