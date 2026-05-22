const express = require('express');
const router = express.Router();
const db = require('../database/db');
const bot = require('../bot/index');
const logger = require('./logger');

// === ROTAS DE VAGAS ===

// Listar todas as vagas
router.get('/jobs', async (req, res) => {
  try {
    const jobs = await db.getJobs();
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar vagas.' });
  }
});

// Alternar status de favorita
router.post('/jobs/:id/favorite', async (req, res) => {
  try {
    const job = await db.toggleFavorite(req.params.id);
    if (job) {
      // Adiciona entrada no histórico
      await db.addHistoryEntry(
        job.isFavorite ? 'Vaga adicionada aos favoritos' : 'Vaga removida dos favoritos',
        job.id,
        job.title,
        job.company
      );
      res.json(job);
    } else {
      res.status(404).json({ error: 'Vaga não encontrada.' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Erro ao favoritar vaga.' });
  }
});

// Alterar status de candidatura manualmente
router.post('/jobs/:id/status', async (req, res) => {
  const { status } = req.body;
  try {
    const job = await db.updateJobStatus(req.params.id, status);
    if (job) {
      await db.addHistoryEntry(`Status alterado manualmente para: ${status}`, job.id, job.title, job.company);
      res.json(job);
    } else {
      res.status(404).json({ error: 'Vaga não encontrada.' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Erro ao atualizar status.' });
  }
});


// === ROTAS DE CONFIGURAÇÃO ===

// Obter dados pessoais e chaves de busca
router.get('/settings', async (req, res) => {
  try {
    const settings = await db.getSettings();
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar configurações.' });
  }
});

// Atualizar configurações do bot
router.post('/settings', async (req, res) => {
  try {
    const updatedSettings = await db.saveSettings(req.body);
    res.json(updatedSettings);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao salvar configurações.' });
  }
});


// === ROTAS DO HISTÓRICO ===

// Obter histórico de atividades
router.get('/history', async (req, res) => {
  try {
    const history = await db.getHistory();
    res.json(history);
  } catch (error) {
    res.status(500).json({ error: 'Erro ao buscar histórico.' });
  }
});


// === ROTAS DE CONTROLE E LOG DO BOT ===

// Consultar estado atual do bot
router.get('/bot/status', (req, res) => {
  res.json(bot.getState());
});

// Iniciar raspagem de vagas (Processamento Assíncrono)
router.post('/bot/scrape', async (req, res) => {
  const state = bot.getState();
  if (state.status !== 'idle') {
    return res.status(400).json({ error: 'O bot está ocupado no momento.' });
  }

  // Roda em background para não travar a requisição REST
  bot.scrapeJobs().catch(err => {
    console.error('Erro em segundo plano na raspagem:', err);
  });

  res.json({ message: 'Raspagem iniciada com sucesso.' });
});

// Iniciar candidatura automatizada para vaga (Processamento Assíncrono)
router.post('/bot/apply/:id', async (req, res) => {
  const state = bot.getState();
  if (state.status !== 'idle') {
    return res.status(400).json({ error: 'O bot está ocupado no momento.' });
  }

  const jobId = req.params.id;

  // Executa em background
  bot.applyToJob(jobId).catch(err => {
    console.error('Erro em segundo plano na candidatura:', err);
  });

  res.json({ message: 'Processo de candidatura iniciado.' });
});

// Iniciar candidatura automatizada em lote (Processamento Assíncrono)
router.post('/bot/apply-all', async (req, res) => {
  const state = bot.getState();
  if (state.status !== 'idle') {
    return res.status(400).json({ error: 'O bot está ocupado no momento.' });
  }

  // Executa em segundo plano
  bot.applyToAllJobs().catch(err => {
    console.error('Erro em segundo plano no lote de candidaturas:', err);
  });

  res.json({ message: 'Processo de candidatura em lote iniciado.' });
});


// Server-Sent Events (SSE) para transmissão dos logs do Bot em tempo real
router.get('/bot/logs', (req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    'Connection': 'keep-alive',
    'Access-Control-Allow-Origin': '*'
  });

  // Envia logs históricos armazenados em memória imediatamente
  const historyLogs = logger.getLogs();
  historyLogs.forEach(entry => {
    res.write(`data: ${JSON.stringify(entry)}\n\n`);
  });

  // Registra ouvinte para novos eventos de log do bot
  const onLog = (logEntry) => {
    res.write(`data: ${JSON.stringify(logEntry)}\n\n`);
  };

  logger.on('log', onLog);

  // Garante a remoção do listener quando o cliente fechar a aba ou desconectar
  req.on('close', () => {
    logger.removeListener('log', onLog);
  });
});

module.exports = router;
