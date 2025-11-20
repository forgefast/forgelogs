# Correção do Erro de Metadata no ForgeLogs

## Problema

Erro 500 ao consultar logs:
```
pydantic_core._pydantic_core.ValidationError: 1 validation error for LogEntryResponse
metadata
  Input should be a valid dictionary [type=dict_type, input_value=MetaData(), input_type=MetaData]
```

## Causa

O método `from_orm` estava tentando usar `getattr(obj, 'metadata', None)`, mas isso retornava o `metadata` do SQLAlchemy Base (que é um objeto `MetaData`) ao invés do valor da coluna `log_metadata`.

## Solução

Corrigido o método `from_orm` em `backend/api/schemas/log_schemas.py` para:
1. Usar apenas `log_metadata` (nome do atributo Python)
2. Verificar se não é o `MetaData` do SQLAlchemy
3. Garantir que sempre retorna `dict` ou `None`

## Como Aplicar

1. **Reiniciar o servidor ForgeLogs:**
   ```bash
   cd forgelogs
   # Parar servidor atual (Ctrl+C)
   python3 -m backend.main
   ```

2. **Testar:**
   ```bash
   curl "http://localhost:8002/api/logs?limit=1"
   ```

## Arquivo Modificado

- `backend/api/schemas/log_schemas.py` - Método `LogEntryResponse.from_orm()`

