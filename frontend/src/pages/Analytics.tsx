import { useQuery } from '@tanstack/react-query'
import { api } from '../services/api'
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'

const COLORS = ['#0ea5e9', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6']

export default function Analytics() {
  const { data: analytics, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: () => api.getAnalytics(),
  })

  const { data: aiAnalysis } = useQuery({
    queryKey: ['ai-analysis'],
    queryFn: () => api.getAIAnalysis(),
  })

  if (isLoading) {
    return <div className="text-center py-12">Carregando...</div>
  }

  // Preparar dados para gráficos
  const severityData = analytics?.logs_by_severity
    ? Object.entries(analytics.logs_by_severity).map(([name, value]) => ({
        name,
        value,
      }))
    : []

  const categoryData = analytics?.logs_by_category
    ? Object.entries(analytics.logs_by_category).map(([name, value]) => ({
        name,
        value,
      }))
    : []

  const typeData = analytics?.logs_by_type
    ? Object.entries(analytics.logs_by_type).map(([name, value]) => ({
        name,
        value,
      }))
    : []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Analytics</h2>
        <p className="mt-1 text-sm text-gray-500">
          Análise e estatísticas dos logs
        </p>
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Distribuição por Severidade */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Distribuição por Severidade
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={severityData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) =>
                  `${name}: ${(percent * 100).toFixed(0)}%`
                }
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {severityData.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Distribuição por Categoria */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Distribuição por Categoria
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#0ea5e9" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Distribuição por Tipo */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Distribuição por Tipo
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={typeData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="value" fill="#10b981" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Análise com IA */}
      {aiAnalysis && (
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Análise com IA
          </h3>
          <div className="space-y-4">
            {aiAnalysis.patterns && aiAnalysis.patterns.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-700 mb-2">Padrões Identificados</h4>
                <ul className="list-disc list-inside space-y-1">
                  {aiAnalysis.patterns.map((pattern: any, index: number) => (
                    <li key={index} className="text-sm text-gray-600">
                      {pattern.message} (Severidade: {pattern.severity})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.suggestions && aiAnalysis.suggestions.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-700 mb-2">Sugestões</h4>
                <ul className="list-disc list-inside space-y-1">
                  {aiAnalysis.suggestions.map((suggestion: any, index: number) => (
                    <li key={index} className="text-sm text-gray-600">
                      {suggestion.message} (Prioridade: {suggestion.priority})
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {aiAnalysis.common_issues && aiAnalysis.common_issues.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-700 mb-2">
                  Problemas Comuns
                </h4>
                <ul className="list-disc list-inside space-y-1">
                  {aiAnalysis.common_issues.map((issue: any, index: number) => (
                    <li key={index} className="text-sm text-gray-600">
                      {issue.type}: {issue.count} ocorrências (
                      {issue.percentage.toFixed(1)}%)
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

