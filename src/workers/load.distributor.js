import workerManager from './worker.manager.js';

export async function distribute(job) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      clearInterval(poll);
      reject(new Error('Worker timeout: no free worker within 30s'));
    }, 30000);

    const poll = setInterval(() => {
      const worker = workerManager.getFree();
      if (!worker) return;

      clearInterval(poll);
      clearTimeout(timeout);

      worker.busy = true;
      worker.process(job)
        .then(resolve)
        .catch(reject)
        .finally(() => { worker.busy = false; });
    }, 200);
  });
}
