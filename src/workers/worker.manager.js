import { LLMWorker } from './llm.worker.js';

class WorkerManager {
  constructor(size) {
    this.workers = Array.from({ length: size }, (_, i) => new LLMWorker(i));
    console.log(`[WorkerManager] Pool created with ${size} workers`);
  }

  getFree() {
    return this.workers.find((w) => !w.busy) ?? null;
  }
}

const poolSize = parseInt(process.env.WORKER_POOL_SIZE, 10) || 4;
const workerManager = new WorkerManager(poolSize);

export default workerManager;
