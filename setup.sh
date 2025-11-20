#!/bin/bash

set -e

echo "Setting up ForgeLogs..."

# Criar virtual environment se não existir
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

# Ativar virtual environment
source venv/bin/activate

# Instalar dependências
echo "Installing Python dependencies..."
pip install --upgrade pip
pip install -r requirements.txt

# Criar diretórios necessários
mkdir -p logs
mkdir -p data

echo "ForgeLogs setup complete!"
echo "To start the server, run: ./start.sh"

