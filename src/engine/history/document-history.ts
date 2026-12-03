import type { HabiDocument } from "@/engine/document/model";

export interface DocumentCommand {
  label: string;
  before: HabiDocument;
  after: HabiDocument;
  coalesceKey?: string;
  timestamp: number;
}

export interface HistoryAvailability {
  canUndo: boolean;
  canRedo: boolean;
  undoLabel: string | null;
  redoLabel: string | null;
}

/**
 * Bounded command history. Commands retain immutable document snapshots so every
 * supported edit path (canvas, layer panel, and properties) shares one undo stack.
 * Repeated changes to the same property coalesce into one user-facing action.
 */
export class DocumentHistory {
  private undoStack: DocumentCommand[] = [];
  private redoStack: DocumentCommand[] = [];

  constructor(
    private readonly limit = 100,
    private readonly coalesceWindowMs = 800,
  ) {}

  reset(): void {
    this.undoStack = [];
    this.redoStack = [];
  }

  record(
    before: HabiDocument,
    after: HabiDocument,
    label: string,
    options: { coalesceKey?: string; timestamp?: number } = {},
  ): void {
    if (before === after || before.id !== after.id) return;
    const timestamp = options.timestamp ?? Date.now();
    const previous = this.undoStack[this.undoStack.length - 1];

    if (
      options.coalesceKey &&
      previous?.coalesceKey === options.coalesceKey &&
      timestamp - previous.timestamp <= this.coalesceWindowMs
    ) {
      previous.after = after;
      previous.timestamp = timestamp;
      previous.label = label;
    } else {
      this.undoStack.push({
        label,
        before,
        after,
        coalesceKey: options.coalesceKey,
        timestamp,
      });
      if (this.undoStack.length > this.limit) this.undoStack.shift();
    }
    this.redoStack = [];
  }

  undo(): HabiDocument | null {
    const command = this.undoStack.pop();
    if (!command) return null;
    this.redoStack.push(command);
    return command.before;
  }

  redo(): HabiDocument | null {
    const command = this.redoStack.pop();
    if (!command) return null;
    this.undoStack.push(command);
    return command.after;
  }

  availability(): HistoryAvailability {
    return {
      canUndo: this.undoStack.length > 0,
      canRedo: this.redoStack.length > 0,
      undoLabel: this.undoStack.at(-1)?.label ?? null,
      redoLabel: this.redoStack.at(-1)?.label ?? null,
    };
  }
}
