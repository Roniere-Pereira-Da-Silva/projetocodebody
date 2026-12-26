# Codebody - Sua Assistente de Gestão de Sala de Aula (Web)

Este projeto está pronto para ser implantado em servidores Web como a **Hostinger**. Ele utiliza Next.js 15 e está preparado para integração com bancos de dados SQL remotos.

## 🚀 Como fazer o deploy na Hostinger

1. **Gere o Build**: No seu terminal local, rode `npm run build`.
2. **Compacte o Projeto**: Compacte as pastas `.next`, `public`, `package.json` e `next.config.ts` em um arquivo ZIP.
3. **Upload**: No Gerenciador de Arquivos da Hostinger (Seção Node.js), faça o upload do ZIP e extraia.
4. **Variáveis de Ambiente**: No painel da Hostinger, adicione as variáveis de ambiente presentes no arquivo `.env.example` (DB_HOST, DB_USER, etc).
5. **Instale e Inicie**: Clique em "NPM Install" e depois em "Run Build" (se o painel permitir) ou simplesmente inicie a aplicação.

## 💾 Banco de Dados

*   **Atual**: O sistema utiliza `localStorage` para salvar os dados no navegador do usuário enquanto o banco SQL não é conectado.
*   **Próximo Passo**: Para usar o SQL da Hostinger, as funções de salvamento em `src/app/dashboard` devem ser conectadas às **Server Actions** utilizando um driver como `mysql2` ou um ORM como `Prisma`.

## 🤖 Inteligência Artificial

Para as funções de IA funcionarem, lembre-se de adicionar sua `GEMINI_API_KEY` nas configurações de ambiente do servidor.
