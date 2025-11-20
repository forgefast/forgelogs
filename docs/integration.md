# Integração com ForgeTest Studio

Este documento descreve como integrar ForgeLogs com ForgeTest Studio.

## Instalação

### 1. Instalar dependências

No diretório do ForgeTest Studio:

```bash
npm install @forgelogs/react
```

Ou adicionar ao `package.json`:

```json
{
  "dependencies": {
    "@forgelogs/react": "file:../forgelogs/frontend-sdk/react"
  }
}
```

## Integração

### 1. No App.tsx do ForgeTest Studio

```typescript
import { useForgeLogs } from '@forgelogs/react';

function App() {
  // Integrar ForgeLogs
  useForgeLogs({
    applicationId: 'forgetest-studio',
    backendUrl: process.env.REACT_APP_FORGELOGS_URL || 'http://localhost:8002',
    enabled: process.env.NODE_ENV === 'development', // Habilitar apenas em desenvolvimento
    logTypes: ['ui', 'error', 'performance'],
    captureInterval: 10000 // Capturar snapshot a cada 10 segundos
  });

  return (
    <Router>
      {/* ... resto do código */}
    </Router>
  );
}
```

### 2. Configurar variáveis de ambiente

Criar arquivo `.env`:

```
REACT_APP_FORGELOGS_URL=http://localhost:8002
```

### 3. Iniciar ForgeLogs Backend

Em um terminal separado:

```bash
cd forgelogs
./setup.sh
./start.sh
```

## Uso Avançado

### Logs Customizados

```typescript
import { useForgeLogsClient } from '@forgelogs/react';

function MyComponent() {
  const client = useForgeLogsClient();
  
  const handleAction = () => {
    client?.log('custom', 'low', 'custom', {
      action: 'test_created',
      testId: 'test-123'
    });
  };
  
  return <button onClick={handleAction}>Create Test</button>;
}
```

## Monitoramento

Após integrar, os logs serão enviados automaticamente para o ForgeLogs. Você pode:

1. Visualizar logs em tempo real via API: `http://localhost:8002/api/docs`
2. Consultar logs de UI issues: `GET /api/logs/ui-issues?application_id=forgetest-studio`
3. Obter análise com IA: `GET /api/analytics/ai-analysis?application_id=forgetest-studio`

