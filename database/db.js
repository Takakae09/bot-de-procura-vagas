const fs = require('fs').promises;
const path = require('path');

const dbPath = path.join(__dirname, 'db.json');

// Helper para ler o arquivo do banco de dados
async function readDb() {
  try {
    const data = await fs.readFile(dbPath, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('Erro ao ler o banco de dados:', error);
    // Se o arquivo não existir ou estiver corrompido, retorna estrutura básica
    return { settings: {}, jobs: [], history: [] };
  }
}

// Helper para salvar os dados no arquivo
async function writeDb(data) {
  try {
    await fs.writeFile(dbPath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (error) {
    console.error('Erro ao escrever no banco de dados:', error);
    return false;
  }
}

const db = {
  // CONFIGURAÇÕES
  async getSettings() {
    const data = await readDb();
    return data.settings || {};
  },

  async saveSettings(newSettings) {
    const data = await readDb();
    data.settings = { ...data.settings, ...newSettings };
    await writeDb(data);
    return data.settings;
  },

  // VAGAS
  async getJobs() {
    const data = await readDb();
    return data.jobs || [];
  },

  async addJob(job) {
    const data = await readDb();
    if (!data.jobs) data.jobs = [];
    
    // Evita duplicatas pelo link da vaga
    const exists = data.jobs.some(j => j.url === job.url || j.id === job.id);
    if (!exists) {
      const newJob = {
        id: job.id || `job-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        title: job.title,
        company: job.company,
        location: job.location || 'Remoto',
        url: job.url,
        source: job.source,
        dateFound: new Date().toISOString(),
        isFavorite: false,
        status: 'Found' // 'Found', 'Applied', 'Failed'
      };
      data.jobs.unshift(newJob); // Adiciona no início da lista
      await writeDb(data);
      return newJob;
    }
    return null;
  },

  async toggleFavorite(jobId) {
    const data = await readDb();
    const job = data.jobs.find(j => j.id === jobId);
    if (job) {
      job.isFavorite = !job.isFavorite;
      await writeDb(data);
      return job;
    }
    return null;
  },

  async updateJobStatus(jobId, status) {
    const data = await readDb();
    const job = data.jobs.find(j => j.id === jobId);
    if (job) {
      job.status = status; // 'Found', 'Applied', 'Failed'
      await writeDb(data);
      return job;
    }
    return null;
  },

  // HISTÓRICO
  async getHistory() {
    const data = await readDb();
    return data.history || [];
  },

  async addHistoryEntry(action, jobId, jobTitle, company) {
    const data = await readDb();
    if (!data.history) data.history = [];

    const entry = {
      id: `hist-${Date.now()}`,
      jobId,
      jobTitle,
      company,
      action, // ex: 'Applied via Bot', 'Scraped', 'Favorited'
      timestamp: new Date().toISOString()
    };
    
    data.history.unshift(entry);
    await writeDb(data);
    return entry;
  }
};

module.exports = db;
