import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api, LogsQueryParams } from '../services/api'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { Link } from 'react-router-dom'

export default function LogsList() {
  const [filters, setFilters] = useState<LogsQueryParams>({
    limit: 50,
    offset: 0,
  })

  const { data: logs, isLoading } = useQuery({
    queryKey: ['logs', filters],
    queryFn: () => api.getLogs(filters),
  })

  const severityColors = {
    critical: 'bg-red-100 text-red-800',
    high: 'bg-orange-100 text-orange-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-blue-100 text-blue-800',
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Logs</h2>
        <p className="mt-1 text-sm text-gray-500">
          Visualize e filtre todos os logs do sistema
        </p>
      </div>

      {/* Filtros */}
      <div className="bg-white shadow rounded-lg p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Categoria
            </label>
            <select
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              value={filters.category || ''}
              onChange={(e) =>
                setFilters({ ...filters, category: e.target.value || undefined })
              }
            >
              <option value="">Todas</option>
              <option value="ui">UI</option>
              <option value="performance">Performance</option>
              <option value="error">Error</option>
              <option value="accessibility">Accessibility</option>
              <option value="security">Security</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Severidade
            </label>
            <select
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              value={filters.severity || ''}
              onChange={(e) =>
                setFilters({ ...filters, severity: e.target.value || undefined })
              }
            >
              <option value="">Todas</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Application ID
            </label>
            <input
              type="text"
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              value={filters.application_id || ''}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  application_id: e.target.value || undefined,
                })
              }
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Tipo
            </label>
            <select
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-primary-500 focus:ring-primary-500"
              value={filters.log_type || ''}
              onChange={(e) =>
                setFilters({ ...filters, log_type: e.target.value || undefined })
              }
            >
              <option value="">Todos</option>
              <option value="ui_snapshot">UI Snapshot</option>
              <option value="ui_element">UI Element</option>
              <option value="ui_issue">UI Issue</option>
              <option value="performance">Performance</option>
              <option value="error">Error</option>
              <option value="network_error">Network Error</option>
              <option value="accessibility">Accessibility</option>
              <option value="security">Security</option>
              <option value="custom">Custom</option>
            </select>
          </div>
        </div>
      </div>

      {/* Tabela de logs */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        {isLoading ? (
          <div className="text-center py-12">Carregando...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Severidade
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Categoria
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Aplicação
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Data
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {logs?.map((log) => (
                  <tr key={log.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {log.log_type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          severityColors[log.severity] || severityColors.low
                        }`}
                      >
                        {log.severity}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {log.category}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {log.application_id}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {format(new Date(log.timestamp), "dd/MM/yyyy HH:mm", {
                        locale: ptBR,
                      })}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <Link
                        to={`/logs/${log.id}`}
                        className="text-primary-600 hover:text-primary-900"
                      >
                        Ver detalhes
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

