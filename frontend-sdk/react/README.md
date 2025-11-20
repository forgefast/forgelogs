# ForgeLogs React SDK

SDK React para integração com ForgeLogs.

## Instalação

```bash
npm install @forgelogs/react
```

## Uso

### Hook useForgeLogs

```typescript
import { useForgeLogs } from '@forgelogs/react';

function App() {
  useForgeLogs({
    applicationId: 'my-app',
    backendUrl: 'http://localhost:8002',
    enabled: true,
    logTypes: ['ui', 'error', 'performance'],
    captureInterval: 10000 // 10 segundos
  });

  return <YourApp />;
}
```

### Provider

```typescript
import { ForgeLogsProvider, useForgeLogsClient } from '@forgelogs/react';

function App() {
  return (
    <ForgeLogsProvider
      config={{
        applicationId: 'my-app',
        backendUrl: 'http://localhost:8002',
        enabled: true
      }}
    >
      <YourApp />
    </ForgeLogsProvider>
  );
}

// Em qualquer componente filho
function MyComponent() {
  const client = useForgeLogsClient();
  
  const handleClick = () => {
    client?.log('custom', 'low', 'custom', {
      action: 'button_click',
      buttonId: 'my-button'
    });
  };

  return <button onClick={handleClick}>Click me</button>;
}
```

## Configuração

- `applicationId`: ID único da aplicação
- `backendUrl`: URL do backend ForgeLogs
- `enabled`: Habilitar/desabilitar logging
- `logTypes`: Tipos de logs a capturar (opcional, todos por padrão)
- `captureInterval`: Intervalo para captura automática de UI snapshots (ms)
- `batchSize`: Tamanho do batch para envio de logs
- `batchInterval`: Intervalo para envio em batch (ms)

