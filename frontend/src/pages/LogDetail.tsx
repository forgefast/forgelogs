import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export default function LogDetail() {
  const { id } = useParams<{ id: string }>()

  const { data: log, isLoading } = useQuery({
    queryKey: ['log', id],
    queryFn: () => api.getLog(id!),
    enabled: !!id,
  })

  if (isLoading) {
    return <div className="text-center py-12">Carregando...</div>
  }

  if (!log) {
    return <div className="text-center py-12">Log não encontrado</div>
  }

  const severityColors = {
    critical: 'bg-red-100 text-red-800',
    high: 'bg-orange-100 text-orange-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-blue-100 text-blue-800',
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Detalhes do Log</h2>
        <p className="mt-1 text-sm text-gray-500">ID: {log.id}</p>
      </div>

      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-4 py-5 sm:p-6 space-y-6">
          {/* Informações básicas */}
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500">Tipo</dt>
              <dd className="mt-1 text-sm text-gray-900">{log.log_type}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Severidade</dt>
              <dd className="mt-1">
                <span
                  className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                    severityColors[log.severity] || severityColors.low
                  }`}
                >
                  {log.severity}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Categoria</dt>
              <dd className="mt-1 text-sm text-gray-900">{log.category}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">
                Application ID
              </dt>
              <dd className="mt-1 text-sm text-gray-900">
                {log.application_id}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Page URL</dt>
              <dd className="mt-1 text-sm text-gray-900 break-all">
                {log.page_url}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Session ID</dt>
              <dd className="mt-1 text-sm text-gray-900">{log.session_id}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Timestamp</dt>
              <dd className="mt-1 text-sm text-gray-900">
                {format(new Date(log.timestamp), "dd/MM/yyyy HH:mm:ss", {
                  locale: ptBR,
                })}
              </dd>
            </div>
          </div>

          {/* Dados do log */}
          <div>
            <dt className="text-sm font-medium text-gray-500 mb-2">Data</dt>
            <dd className="mt-1">
              <pre className="bg-gray-50 p-4 rounded-lg overflow-auto text-xs">
                {JSON.stringify(log.data, null, 2)}
              </pre>
            </dd>
          </div>

          {/* Metadados */}
          {log.metadata && (
            <div>
              <dt className="text-sm font-medium text-gray-500 mb-2">
                Metadata
              </dt>
              <dd className="mt-1">
                <pre className="bg-gray-50 p-4 rounded-lg overflow-auto text-xs">
                  {JSON.stringify(log.metadata, null, 2)}
                </pre>
              </dd>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

