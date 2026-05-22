const express = require('express');
const cors = require('cors');
const path = require('path');
const routes = require('./routes');
const db = require('../database/db');
const logger = require('./logger');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Roteador da API
app.use('/api', routes);

// Serve arquivos estáticos do frontend (Dashboard)
app.use(express.static(path.join(__dirname, '../frontend')));

// === ROTAS DO SANDBOX PORTAL DE CARREIRAS (Área de Teste do Bot) ===

// Página de Detalhe da Vaga e Formulário de Candidatura
app.get('/sandbox/job/:id', async (req, res) => {
  const jobId = req.params.id;
  const jobs = await db.getJobs();
  const job = jobs.find(j => j.id === jobId);

  if (!job) {
    return res.status(404).send('<h1>Vaga não encontrada no Sandbox</h1>');
  }

  // Gera uma página de carreiras premium simulada para preenchimento
  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>ByteCraft Studio - Carreiras</title>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap" rel="stylesheet">
      <style>
        :root {
          --bg-dark: #0f1016;
          --bg-card: #181a24;
          --accent: #6366f1;
          --accent-hover: #4f46e5;
          --text-main: #f3f4f6;
          --text-muted: #9ca3af;
          --border: rgba(255, 255, 255, 0.08);
        }
        
        * {
          box-sizing: border-box;
          margin: 0;
          padding: 0;
        }

        body {
          font-family: 'Outfit', sans-serif;
          background-color: var(--bg-dark);
          color: var(--text-main);
          line-height: 1.6;
          padding: 40px 20px;
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
        }

        .container {
          max-width: 800px;
          width: 100%;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 20px;
          padding: 40px;
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
        }

        header {
          border-bottom: 1px solid var(--border);
          padding-bottom: 24px;
          margin-bottom: 30px;
        }

        .logo {
          font-weight: 800;
          font-size: 24px;
          color: var(--accent);
          text-transform: uppercase;
          letter-spacing: 2px;
          margin-bottom: 8px;
        }

        .job-badge {
          display: inline-block;
          background: rgba(99, 102, 241, 0.15);
          color: #a5b4fc;
          padding: 4px 12px;
          border-radius: 50px;
          font-size: 12px;
          font-weight: 600;
          margin-bottom: 15px;
        }

        h1 {
          font-size: 32px;
          font-weight: 800;
          line-height: 1.2;
          margin-bottom: 10px;
        }

        .meta {
          color: var(--text-muted);
          font-size: 14px;
          display: flex;
          gap: 20px;
        }

        .job-details {
          margin-bottom: 40px;
        }

        .job-details h2 {
          font-size: 20px;
          margin-bottom: 12px;
          font-weight: 600;
        }

        .job-details p, .job-details ul {
          color: var(--text-muted);
          margin-bottom: 20px;
        }

        .job-details ul {
          padding-left: 20px;
        }

        .job-details li {
          margin-bottom: 8px;
        }

        .form-section {
          background: rgba(255, 255, 255, 0.02);
          border: 1px solid var(--border);
          padding: 30px;
          border-radius: 16px;
        }

        .form-section h3 {
          font-size: 22px;
          margin-bottom: 20px;
          font-weight: 600;
          border-left: 4px solid var(--accent);
          padding-left: 12px;
        }

        .form-group {
          margin-bottom: 20px;
        }

        label {
          display: block;
          font-size: 14px;
          font-weight: 600;
          margin-bottom: 8px;
          color: var(--text-main);
        }

        input[type="text"], input[type="email"] {
          width: 100%;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid var(--border);
          border-radius: 8px;
          padding: 12px 16px;
          color: var(--text-main);
          font-family: inherit;
          font-size: 15px;
          transition: all 0.3s ease;
        }

        input[type="text"]:focus, input[type="email"]:focus {
          outline: none;
          border-color: var(--accent);
          background: rgba(99, 102, 241, 0.05);
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.2);
        }

        input[type="file"] {
          display: block;
          width: 100%;
          color: var(--text-muted);
          font-size: 14px;
          padding: 10px 0;
        }

        .checkbox-group {
          display: flex;
          align-items: flex-start;
          gap: 10px;
          margin-top: 10px;
        }

        .checkbox-group input {
          margin-top: 5px;
        }

        .checkbox-group label {
          font-size: 13px;
          color: var(--text-muted);
          font-weight: normal;
          cursor: pointer;
        }

        button {
          width: 100%;
          background: var(--accent);
          color: white;
          border: none;
          padding: 14px;
          border-radius: 8px;
          font-size: 16px;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.3s ease, transform 0.1s ease;
          margin-top: 20px;
        }

        button:hover {
          background: var(--accent-hover);
        }

        button:active {
          transform: scale(0.98);
        }
      </style>
    </head>
    <body>
      <div class="container">
        <header>
          <div class="logo">ByteCraft Studio</div>
          <div class="job-badge">Sandbox Career Portal</div>
          <h1>${job.title}</h1>
          <div class="meta">
            <span><strong>Empresa:</strong> ${job.company}</span>
            <span><strong>Localização:</strong> ${job.location}</span>
            <span><strong>Tipo:</strong> Remoto integral</span>
          </div>
        </header>

        <section class="job-details">
          <h2>Sobre a Vaga</h2>
          <p>Buscamos um talento motivado e apaixonado por tecnologia para integrar nosso time de engenharia. Esta vaga é excelente para quem está iniciando sua jornada na programação web e quer trabalhar com tecnologias modernas.</p>
          
          <h2>Requisitos</h2>
          <ul>
            <li>Domínio sólido de HTML5, CSS3 e JavaScript (ES6+).</li>
            <li>Conhecimento prático em pelo menos um framework de frontend (React, Vue ou Angular).</li>
            <li>Capacidade de criar interfaces responsivas e pixel-perfect.</li>
            <li>Versionamento de código com Git.</li>
          </ul>

          <h2>O que oferecemos</h2>
          <ul>
            <li>Trabalho 100% remoto com flexibilidade de horários.</li>
            <li>Mentoria dedicada por desenvolvedores seniores.</li>
            <li>Apoio a estudos (cursos, certificações, livros).</li>
            <li>Ambiente dinâmico, inclusivo e altamente colaborativo.</li>
          </ul>
        </section>

        <section class="form-section">
          <h3>Formulário de Candidatura</h3>
          <form id="applyForm" method="POST" action="/sandbox/apply/${job.id}" enctype="multipart/form-data">
            <div class="form-group">
              <label for="fullName">Nome Completo</label>
              <input type="text" id="fullName" name="fullName" required placeholder="Digite seu nome completo">
            </div>

            <div class="form-group">
              <label for="email">E-mail de Contato</label>
              <input type="email" id="email" name="email" required placeholder="nome@exemplo.com">
            </div>

            <div class="form-group">
              <label for="linkedIn">Perfil do LinkedIn (URL)</label>
              <input type="text" id="linkedIn" name="linkedIn" required placeholder="https://linkedin.com/in/seu-perfil">
            </div>

            <div class="form-group">
              <label for="resume">Currículo profissional (PDF)</label>
              <input type="file" id="resume" name="resume" accept=".pdf" required>
            </div>

            <div class="checkbox-group">
              <input type="checkbox" id="terms" name="terms" required>
              <label for="terms">Declaro que as informações acima são verídicas e autorizo o processamento de meus dados para fins de recrutamento.</label>
            </div>

            <button type="submit" id="submitBtn">Enviar Candidatura Automatizada</button>
          </form>
        </section>
      </div>
    </body>
    </html>
  `;
  res.send(html);
});

// Ação de Receber Envio de Candidatura no Sandbox
app.post('/sandbox/apply/:id', (req, res) => {
  const jobId = req.params.id;
  
  // Renderiza uma página de sucesso premium e estruturada
  const html = `
    <!DOCTYPE html>
    <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Candidatura Recebida - ByteCraft Studio</title>
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800&display=swap" rel="stylesheet">
      <style>
        :root {
          --bg-dark: #0f1016;
          --bg-card: #181a24;
          --success: #10b981;
          --text-main: #f3f4f6;
          --text-muted: #9ca3af;
          --border: rgba(255, 255, 255, 0.08);
        }

        body {
          font-family: 'Outfit', sans-serif;
          background-color: var(--bg-dark);
          color: var(--text-main);
          display: flex;
          justify-content: center;
          align-items: center;
          min-height: 100vh;
          margin: 0;
          padding: 20px;
        }

        .success-container {
          max-width: 500px;
          width: 100%;
          background: var(--bg-card);
          border: 1px solid var(--border);
          border-radius: 24px;
          padding: 40px;
          text-align: center;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
        }

        .success-icon {
          width: 80px;
          height: 80px;
          background: rgba(16, 185, 129, 0.1);
          border: 2px solid var(--success);
          border-radius: 50%;
          display: flex;
          justify-content: center;
          align-items: center;
          margin: 0 auto 30px;
          color: var(--success);
          font-size: 40px;
          font-weight: bold;
        }

        h1 {
          font-size: 28px;
          font-weight: 800;
          margin-bottom: 16px;
        }

        p {
          color: var(--text-muted);
          font-size: 16px;
          line-height: 1.6;
          margin-bottom: 30px;
        }

        .stamp {
          font-size: 12px;
          text-transform: uppercase;
          letter-spacing: 2px;
          color: var(--text-muted);
          background: rgba(255, 255, 255, 0.03);
          border: 1px dashed var(--border);
          padding: 10px;
          border-radius: 8px;
          margin-bottom: 20px;
        }
      </style>
    </head>
    <body>
      <div class="success-container">
        <div class="success-icon">✓</div>
        <h1>Candidatura Enviada!</h1>
        <p>Olá! Seu formulário de candidatura foi processado com sucesso pelo nosso portal Sandbox de teste.</p>
        <div class="stamp">
          <strong>Vaga ID:</strong> ${jobId}<br>
          <strong>Status:</strong> Processado pelo Playwright
        </div>
        <p style="font-size: 14px;">Você pode fechar esta página. A resposta foi transmitida ao seu painel.</p>
      </div>
    </body>
    </html>
  `;
  
  res.send(html);
});

// Qualquer outra rota serve o painel do Frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/index.html'));
});

// Inicialização
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(` JobFlow Auto está rodando localmente!`);
  console.log(` Acesse o painel em: http://localhost:${PORT}`);
  console.log(`==================================================`);
  
  logger.log('Servidor iniciado com sucesso!', 'system');
  logger.log(`Acesse o painel do JobFlow em http://localhost:${PORT}`, 'info');
});
