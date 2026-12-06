import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Project, Step } from '../engine/project/project';
import { sampleProject } from '../engine/project/testProjects';
import { ProjectSaver, SAVE_DELAY_MS, type SaveReport } from './projectSaver';

/** The project at a step: enough to tell one write from another. */
function projectAt(step: Step): Project {
  const project = sampleProject();
  return { ...project, work: { ...project.work, step } };
}

/** A saver of a project kept at the step of framing, telling only what the test listens to. */
function saverWith(saveWork: (id: string, project: Project) => Promise<void>, report: Partial<SaveReport> = {}): ProjectSaver {
  return new ProjectSaver({ saveWork }, 'id', projectAt('framing'), { onWritten: () => undefined, onFailure: () => undefined, ...report });
}

describe('project saver', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('writes the last project once, after changes close together', async () => {
    const saveWork = vi.fn(async () => undefined);
    const saver = saverWith(saveWork);
    saver.later(projectAt('lines'));
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS / 2);
    saver.later(projectAt('detection'));
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS / 2);
    expect(saveWork).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(saveWork).toHaveBeenCalledExactlyOnceWith('id', projectAt('detection'));
  });

  it('writes at once what waits when asked, and nothing after', async () => {
    const saveWork = vi.fn(async () => undefined);
    const saver = saverWith(saveWork);
    saver.later(projectAt('lines'));
    await saver.now();
    expect(saveWork).toHaveBeenCalledExactlyOnceWith('id', projectAt('lines'));
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(saveWork).toHaveBeenCalledOnce();
  });

  it('does not write again a project as it was kept, or as last written', async () => {
    const saveWork = vi.fn(async () => undefined);
    const saver = saverWith(saveWork);
    saver.later(projectAt('framing'));
    await saver.now();
    expect(saveWork).not.toHaveBeenCalled();
    saver.later(projectAt('lines'));
    await saver.now();
    saver.later(projectAt('lines'));
    await saver.now();
    expect(saveWork).toHaveBeenCalledOnce();
  });

  it('tells each write done', async () => {
    const onWritten = vi.fn();
    const saver = saverWith(async () => undefined, { onWritten });
    saver.later(projectAt('lines'));
    await saver.now();
    expect(onWritten).toHaveBeenCalledOnce();
  });

  it('tells a failed write, and writes the project again when asked, before it is closed', async () => {
    const failure = new Error('quota exceeded');
    const saveWork = vi.fn().mockRejectedValueOnce(failure).mockResolvedValue(undefined);
    const onFailure = vi.fn();
    const saver = saverWith(saveWork, { onFailure });
    saver.later(projectAt('lines'));
    await saver.now();
    expect(onFailure).toHaveBeenCalledExactlyOnceWith(failure);
    await saver.now();
    expect(saveWork).toHaveBeenCalledTimes(2);
    expect(saveWork).toHaveBeenLastCalledWith('id', projectAt('lines'));
  });

  it('writes the newer project rather than the one that failed', async () => {
    const saveWork = vi.fn().mockRejectedValueOnce(new Error('quota exceeded')).mockResolvedValue(undefined);
    const saver = saverWith(saveWork);
    saver.later(projectAt('lines'));
    const failedWrite = saver.now();
    saver.later(projectAt('detection'));
    await failedWrite;
    await saver.now();
    expect(saveWork).toHaveBeenCalledTimes(2);
    expect(saveWork).toHaveBeenLastCalledWith('id', projectAt('detection'));
  });
});
