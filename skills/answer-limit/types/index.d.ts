declare module 'claude-code' {
  interface PluginState {
    'answer-limit': {
      // The Mods panel's switch, read from ~/.claude/mods/state.json (the family's shared block).
      isOn: boolean
      isQuiet: boolean
      switchedOff: string[]
      switchSeenAt: number
      // Whether this session's answers are held to the limit: off at the start of every session.
      isLimited: boolean
      // The limit the running turn's prompt carried, by its Mods panel name; null when none did.
      heldTo: string | null
    }
  }
}
