export interface Command {
  id: string;
  label: string;
  /** e.g. "alt+n", "mod+/". "mod" is Ctrl on Windows/Linux and Cmd on macOS. */
  shortcut?: string;
  enabled?: () => boolean;
  run: () => void;
}

export class CommandRegistry {
  private commands = new Map<string, Command>();

  /** Registers commands and returns a function that removes exactly those commands. */
  register(...cmds: Command[]): () => void {
    for (const c of cmds) this.commands.set(c.id, c);
    return () => {
      for (const c of cmds) if (this.commands.get(c.id) === c) this.commands.delete(c.id);
    };
  }
  get(id: string): Command | undefined { return this.commands.get(id); }
  list(): Command[] { return [...this.commands.values()]; }
  isEnabled(id: string): boolean {
    const c = this.commands.get(id);
    return !!c && (c.enabled ? c.enabled() : true);
  }
  run(id: string): boolean {
    const c = this.commands.get(id);
    if (!c || !this.isEnabled(id)) return false;
    c.run();
    return true;
  }
}

export const commands = new CommandRegistry();
