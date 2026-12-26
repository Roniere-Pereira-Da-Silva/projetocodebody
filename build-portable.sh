#!/bin/bash

# =================================================================
# SCRIPT DE COMPILAÇÃO AUTOMÁTICA CODEBODY (ZERO CONFIG)
# =================================================================

set -e

echo "🚀 Iniciando automação de build do Codebody Desktop..."

# 1. Verificar dependências de sistema
if ! command -v node &> /dev/null; then
    echo "📦 Node.js não encontrado. Instalando..."
    sudo apt update
    sudo apt install -y nodejs npm build-essential
fi

# 2. Instalar dependências do projeto
echo "🛠️ Instalando dependências e compilando banco de dados nativo..."
npm install

# 3. Gerar build estático do Next.js
echo "🏗️ Gerando interface do usuário (Next.js)..."
npm run build

# 4. Gerar o executável Desktop (.AppImage e .deb)
echo "📦 Empacotando aplicativo Desktop..."
npm run electron:build

# 5. Finalização
echo "--------------------------------------------------------"
echo "✅ SUCESSO! O arquivo .AppImage está pronto."
echo "📍 Local: $(pwd)/dist-desktop/"
echo "--------------------------------------------------------"

# Abrir a pasta de saída se possível
if command -v xdg-open &> /dev/null; then
    xdg-open dist-desktop
fi
