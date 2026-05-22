const db = require('../database/db');
const logger = require('../backend/logger');
const publicScrapers = require('./scrapers/publicScrapers');
const sandboxApplier = require('./scrapers/sandboxApplier');

// Estado interno do Bot
const state = {
  status: 'idle', // 'idle', 'scraping', 'applying'
  currentAction: null,
  currentJobId: null
};

const bot = {
  getState() {
    return state;
  },

  // Ação 1: Varrer a internet/APIs em busca de novas vagas
  async scrapeJobs() {
    if (state.status !== 'idle') {
      logger.log(`Bloqueado: O bot já está executando outra tarefa (${state.status}).`, 'warning');
      return { success: false, reason: 'Bot ocupado' };
    }

    state.status = 'scraping';
    state.currentAction = 'Varrendo vagas de Front-end / JavaScript';
    logger.clear(); // Limpa logs anteriores no painel
    logger.log('--- INICIANDO RASPAGEM DE VAGAS ---', 'system');

    try {
      const settings = await db.getSettings();
      const keywords = settings.keywords || ['Front-end Junior'];
      
      logger.log(`Palavras-chave configuradas: [${keywords.join(', ')}]`, 'info');

      // Executa o scraper do Remotive
      const remotiveCount = await publicScrapers.scrapeRemotive(keywords);
      
      // Executa a simulação controlada do LinkedIn/Indeed
      const simulatedCount = await publicScrapers.simulateSearchLinkedInIndeed(keywords);

      const totalFound = remotiveCount + simulatedCount;
      logger.log(`Varredura completa! Total de vagas adicionadas: ${totalFound}`, 'success');
      logger.log('--- FIM DO PROCESSO DE RASPAGEM ---', 'system');
      
      return { success: true, count: totalFound };
    } catch (error) {
      logger.log(`Erro crítico no processo de raspagem: ${error.message}`, 'error');
      return { success: false, error: error.message };
    } finally {
      state.status = 'idle';
      state.currentAction = null;
    }
  },

  // Ação 2: Efetuar candidatura automática para uma vaga específica
  async applyToJob(jobId) {
    if (state.status !== 'idle') {
      logger.log(`Bloqueado: O bot já está executando outra tarefa (${state.status}).`, 'warning');
      return { success: false, reason: 'Bot ocupado' };
    }

    state.status = 'applying';
    state.currentJobId = jobId;
    state.currentAction = `Candidatando à vaga ID: ${jobId}`;
    logger.clear(); // Limpa logs anteriores para focar na candidatura
    logger.log('--- INICIANDO PROCESSO DE CANDIDATURA AUTOMÁTICA ---', 'system');

    try {
      const settings = await db.getSettings();
      const jobs = await db.getJobs();
      const job = jobs.find(j => j.id === jobId);

      if (!job) {
        throw new Error(`Vaga com ID ${jobId} não encontrada no banco de dados.`);
      }

      logger.log(`Vaga selecionada: "${job.title}" na empresa "${job.company}"`, 'info');

      // Se a vaga for do Sandbox local, roda a automação completa no Playwright!
      if (job.source === 'Sandbox Board' || job.id.startsWith('sandbox-')) {
        logger.log('Identificada vaga local Sandbox. Iniciando motor Playwright...', 'system');
        
        const result = await sandboxApplier.applyToSandboxJob(jobId, settings);
        
        if (result.success) {
          logger.log('--- CANDIDATURA CONCLUÍDA COM SUCESSO ---', 'system');
          return { success: true, screenshot: result.screenshot };
        } else {
          logger.log('--- FALHA NA CANDIDATURA AUTOMÁTICA ---', 'system');
          return { success: false, error: result.error };
        }
      } else {
        // Se for uma vaga externa real (como Remotive), instrui o usuário a abrir no navegador.
        // Isso é excelente e honesto para portfólios, garantindo que o bot saiba lidar com links externos.
        logger.log(`A vaga "${job.title}" é externa (${job.source}).`, 'info');
        logger.log(`Redirecionando para a página oficial com segurança: ${job.url}`, 'warning');
        
        // Simula a abertura abrindo o navegador do Playwright e apenas apontando para lá,
        // ou avisando que o link direto está disponível no painel.
        // Vamos abrir a página no navegador Playwright (modo visível) para que o recrutador possa ver o bot abrindo a página externa e deixando pronta para preenchimento. Isso é fenomenal!
        logger.log('Abrindo navegador Chromium para que você preencha a vaga manualmente com segurança...', 'system');
        
        const { chromium } = require('playwright');
        const browser = await chromium.launch({ headless: false });
        const page = await browser.newPage();
        await page.goto(job.url);
        
        logger.log('Página carregada com sucesso! O navegador permanecerá aberto por 30 segundos para inspeção.', 'success');
        
        // Mantém aberto um pouco para visualização
        await page.waitForTimeout(30000);
        await browser.close();
        
        // Atualiza como visualizada/aberta no banco de dados
        await db.updateJobStatus(jobId, 'Applied');
        await db.addHistoryEntry('Abertura de vaga externa para candidatura manual', jobId, job.title, job.company);
        
        logger.log('--- PROCESSO DE CANDIDATURA FINALIZADO ---', 'system');
        return { success: true, external: true };
      }
    } catch (error) {
      logger.log(`Erro crítico no processo de candidatura: ${error.message}`, 'error');
      return { success: false, error: error.message };
    } finally {
      state.status = 'idle';
      state.currentAction = null;
      state.currentJobId = null;
    }
  },

  // Ação 3: Efetuar candidatura em lote para todas as vagas locais disponíveis (status 'Found' e de origem Sandbox)
  async applyToAllJobs() {
    if (state.status !== 'idle') {
      logger.log(`Bloqueado: O bot já está executando outra tarefa (${state.status}).`, 'warning');
      return { success: false, reason: 'Bot ocupado' };
    }

    const jobs = await db.getJobs();
    const sandboxJobs = jobs.filter(j => (j.source === 'Sandbox Board' || j.id.startsWith('sandbox')) && j.status === 'Found');

    if (sandboxJobs.length === 0) {
      logger.clear();
      logger.log('--- CANDIDATURA EM LOTE ---', 'system');
      logger.log('Nenhuma vaga do portal Sandbox disponível para candidatura automática (status: Disponível).', 'warning');
      logger.log('Varra novas vagas ou redefina o status das vagas para testar.', 'info');
      return { success: false, reason: 'Nenhuma vaga disponível' };
    }

    state.status = 'applying';
    state.currentAction = `Candidatura em lote (${sandboxJobs.length} vagas)`;
    logger.clear();
    logger.log('--- INICIANDO CANDIDATURA EM MASSA AUTOMÁTICA ---', 'system');
    logger.log(`Total de vagas identificadas para automação: ${sandboxJobs.length}`, 'info');

    let successCount = 0;
    try {
      const settings = await db.getSettings();
      for (let i = 0; i < sandboxJobs.length; i++) {
        const job = sandboxJobs[i];
        logger.log(`\n[Vaga ${i + 1}/${sandboxJobs.length}] Iniciando processo para: "${job.title}" - ${job.company}...`, 'system');
        
        state.currentJobId = job.id;
        const result = await sandboxApplier.applyToSandboxJob(job.id, settings);
        
        if (result.success) {
          successCount++;
          logger.log(`[Vaga ${i + 1}/${sandboxJobs.length}] Candidatura efetuada com sucesso!`, 'success');
        } else {
          logger.log(`[Vaga ${i + 1}/${sandboxJobs.length}] Falha na candidatura: ${result.error}`, 'error');
        }

        // Aguarda 3 segundos de intervalo de segurança entre candidaturas para simulação real
        if (i < sandboxJobs.length - 1) {
          logger.log('Aguardando 3 segundos de intervalo de segurança antes da próxima vaga...', 'info');
          await new Promise(r => setTimeout(r, 3000));
        }
      }

      logger.log(`\n--- PROCESSO DE CANDIDATURA EM LOTE CONCLUÍDO ---`, 'system');
      logger.log(`Candidaturas efetuadas: ${successCount} de ${sandboxJobs.length}`, 'success');
      return { success: true, total: sandboxJobs.length, successCount };
    } catch (error) {
      logger.log(`Erro crítico no processo de lote: ${error.message}`, 'error');
      return { success: false, error: error.message };
    } finally {
      state.status = 'idle';
      state.currentAction = null;
      state.currentJobId = null;
    }
  }
};

module.exports = bot;

