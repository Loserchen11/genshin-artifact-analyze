import { runOptimization, type OptimizationProgress } from '../engine/optimizer';
import type { OptimizationRequest, OptimizationResult } from '../engine/types';

export type WorkerRequestMessage = {
  type: 'RUN';
  runId: number;
  payload: OptimizationRequest;
};

export type WorkerResponseMessage =
  | {
      type: 'PROGRESS';
      runId: number;
      progress: OptimizationProgress;
    }
  | {
      type: 'RESULT';
      runId: number;
      result: OptimizationResult;
    }
  | {
      type: 'ERROR';
      runId: number;
      message: string;
    };

globalThis.addEventListener('message', (event: MessageEvent<WorkerRequestMessage>) => {
  const data = event.data;
  if (!data || data.type !== 'RUN') return;

  try {
    const result = runOptimization(data.payload, (progress) => {
      const msg: WorkerResponseMessage = {
        type: 'PROGRESS',
        runId: data.runId,
        progress,
      };
      globalThis.postMessage(msg);
    });

    const doneMsg: WorkerResponseMessage = {
      type: 'RESULT',
      runId: data.runId,
      result,
    };
    globalThis.postMessage(doneMsg);
  } catch (err) {
    const errMsg: WorkerResponseMessage = {
      type: 'ERROR',
      runId: data.runId,
      message: err instanceof Error ? err.message : '寻优计算发生未知错误',
    };
    globalThis.postMessage(errMsg);
  }
});
