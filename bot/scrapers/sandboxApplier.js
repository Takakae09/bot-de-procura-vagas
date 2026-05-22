const { chromium } = require('playwright');
const db = require('../../database/db');
const logger = require('../../backend/logger');
const fs = require('fs').promises;
const path = require('path');

// Função auxiliar para simular digitação humana com atrasos aleatórios
async function typeLikeHuman(page, selector, text) {
  await page.focus(selector);
  for (const char of text) {
    await page.type(selector, char, { delay: Math.random() * 80 + 30 }); // Atraso de 30 a 110ms por caractere
  }
}

const sandboxApplier = {
  async applyToSandboxJob(jobId, userInfo) {
    logger.log(`Iniciando candidatura automática via Playwright para a vaga ID: ${jobId}`, 'info');
    
    // Garante que o arquivo de currículo de teste existe
    const resumePath = userInfo.resumePath || path.join(process.cwd(), 'curriculo.pdf');
    try {
      await fs.access(resumePath);
      logger.log(`Currículo PDF localizado em: ${resumePath}`, 'info');
    } catch (err) {
      // Se não existir, cria um arquivo PDF dummy para não quebrar a automação
      logger.log(`Aviso: Currículo não encontrado no caminho especificado. Criando PDF temporário de teste...`, 'warning');
      const dummyPdfContent = '%PDF-1.4 ... (Dummy PDF para fins de teste de automação) ...';
      await fs.writeFile(resumePath, dummyPdfContent);
      logger.log(`PDF de teste criado com sucesso em: ${resumePath}`, 'success');
    }

    let browser;
    try {
      logger.log('Abrindo navegador Chromium (modo visível para demonstração)...', 'system');
      
      browser = await chromium.launch({
        headless: false, // Abre o navegador fisicamente para o recrutador/desenvolvedor ver a mágica acontecendo!
        slowMo: 50,      // Desacelera um pouco os cliques do navegador para torná-lo legível
      });

      const context = await browser.newContext({
        viewport: { width: 1280, height: 720 },
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
      });

      const page = await context.newPage();
      
      const targetUrl = `http://localhost:3000/sandbox/job/${jobId}`;
      logger.log(`Navegando até a página de candidatura: ${targetUrl}`, 'info');
      await page.goto(targetUrl, { waitUntil: 'networkidle' });

      // Inicia o preenchimento realista do formulário
      logger.log('Aguardando carregamento do formulário de candidatura...', 'info');
      await page.waitForSelector('#applyForm');

      logger.log(`Digitando nome completo: "${userInfo.fullName}"...`, 'info');
      await typeLikeHuman(page, '#fullName', userInfo.fullName);
      await page.waitForTimeout(500);

      logger.log(`Digitando e-mail de contato: "${userInfo.email}"...`, 'info');
      await typeLikeHuman(page, '#email', userInfo.email);
      await page.waitForTimeout(500);

      logger.log(`Digitando perfil do LinkedIn: "${userInfo.linkedIn}"...`, 'info');
      await typeLikeHuman(page, '#linkedIn', userInfo.linkedIn);
      await page.waitForTimeout(500);

      logger.log('Selecionando arquivo de currículo em PDF...', 'info');
      const fileInput = await page.$('#resume');
      await fileInput.setInputFiles(resumePath);
      await page.waitForTimeout(1000);

      // Marca a opção de aceitação de termos (se houver no sandbox)
      logger.log('Aceitando termos de privacidade e envio...', 'info');
      await page.click('#terms');
      await page.waitForTimeout(800);

      logger.log('Enviando formulário de candidatura (clique no botão)...', 'system');
      await page.click('button[type="submit"]');

      // Aguarda redirecionamento ou tela de sucesso
      logger.log('Aguardando resposta do servidor do portal Sandbox...', 'info');
      await page.waitForSelector('.success-container', { timeout: 10000 });

      // Tira um screenshot da candidatura de sucesso!
      const screenshotDir = path.join(process.cwd(), 'frontend', 'screenshots');
      await fs.mkdir(screenshotDir, { recursive: true });
      const screenshotPath = path.join(screenshotDir, `${jobId}-success.png`);
      
      logger.log(`Tirando screenshot do comprovante de candidatura...`, 'info');
      await page.screenshot({ path: screenshotPath });
      
      logger.log(`Candidatura efetuada com SUCESSO! Comprovante salvo em: ${screenshotPath}`, 'success');
      
      // Atualiza o banco de dados
      await db.updateJobStatus(jobId, 'Applied');
      
      // Obtém dados da vaga para histórico
      const jobs = await db.getJobs();
      const job = jobs.find(j => j.id === jobId);
      const company = job ? job.company : 'Empresa Desconhecida';
      const title = job ? job.title : 'Vaga Desconhecida';
      
      await db.addHistoryEntry('Candidatura Automática Concluída', jobId, title, company);
      
      await page.waitForTimeout(2000); // Dá um tempo para o usuário ver a tela final
      
      return { success: true, screenshot: `/screenshots/${jobId}-success.png` };
    } catch (error) {
      logger.log(`ERRO na candidatura automática: ${error.message}`, 'error');
      await db.updateJobStatus(jobId, 'Failed');
      return { success: false, error: error.message };
    } finally {
      if (browser) {
        logger.log('Fechando navegador Chromium do Playwright.', 'system');
        await browser.close();
      }
    }
  }
};

module.exports = sandboxApplier;
