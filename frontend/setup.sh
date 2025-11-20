#!/bin/bash
set -e

echo "Instalando dependências do frontend..."

# Verificar se package-lock.json existe
if [ -f "package-lock.json" ]; then
    echo "Usando npm ci para instalação reproduzível..."
    timeout 300 npm ci || {
        echo "npm ci falhou, tentando npm install..."
        timeout 300 npm install
    }
else
    echo "package-lock.json não encontrado, usando npm install..."
    timeout 300 npm install
fi

# Verificar instalação
if [ ! -d "node_modules" ]; then
    echo "ERRO: node_modules não foi criado"
    exit 1
fi

# Verificar se vite está disponível
if [ ! -f "node_modules/.bin/vite" ]; then
    echo "ERRO: vite não encontrado após instalação"
    exit 1
fi

echo "✅ Dependências instaladas com sucesso"

