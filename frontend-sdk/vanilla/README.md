# ForgeLogs Vanilla JavaScript SDK

SDK JavaScript vanilla para integração com ForgeLogs sem frameworks.

## Instalação

```html
<script src="forge-logs.js"></script>
```

Ou via npm:

```bash
npm install @forgelogs/vanilla
```

## Uso

### Básico

```javascript
const logger = new ForgeLogs({
  applicationId: 'my-app',
  backendUrl: 'http://localhost:8002',
  enabled: true,
  logTypes: ['ui', 'error', 'performance']
});

// Log customizado
logger.log('custom', 'low', 'custom', {
  action: 'button_click',
  buttonId: 'my-button'
});

// Capturar snapshot manualmente
logger.captureUISnapshot();

// Forçar envio de logs
await logger.flush();
```

### Configuração

- `applicationId`: ID único da aplicação
- `backendUrl`: URL do backend ForgeLogs
- `enabled`: Habilitar/desabilitar logging
- `logTypes`: Tipos de logs a capturar (opcional)
- `captureInterval`: Intervalo para captura automática (ms)
- `batchSize`: Tamanho do batch
- `batchInterval`: Intervalo para envio em batch (ms)
- `onError`: Callback para erros

## Métodos

- `log(logType, severity, category, data)`: Enviar log customizado
- `captureUISnapshot()`: Capturar snapshot de UI manualmente
- `capturePerformanceMetrics()`: Capturar métricas de performance
- `flush()`: Forçar envio de logs pendentes
- `getSessionId()`: Obter ID da sessão atual
- `setEnabled(enabled)`: Habilitar/desabilitar
- `destroy()`: Destruir instância e limpar recursos

