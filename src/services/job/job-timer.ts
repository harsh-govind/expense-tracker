import "server-only";

import { runJobs } from "@/services/job/job.service";

const FIRST_RUN_MS = 15_000;

const INTERVAL_MS = 10 * 60_000;

export function startJobs() {
  let isRunning = false;

  async function tick() {
    if (isRunning) {
      return;
    }

    isRunning = true;

    try {
      await runJobs();
    } catch (error) {
      console.error("Jobs failed", error);
    } finally {
      isRunning = false;
    }
  }

  setTimeout(tick, Number(process.env.JOB_DELAY_MS) || FIRST_RUN_MS);
  setInterval(tick, INTERVAL_MS);
}
