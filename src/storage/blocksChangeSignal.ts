type BlocksChangeListener = (source: symbol | null) => void;

const blocksChangeListeners = new Set<BlocksChangeListener>();

export function notifyBlocksChanged(source: symbol | null = null): void {
  for (const listener of [...blocksChangeListeners]) {
    listener(source);
  }
}

export function subscribeToBlocksChanges(listener: BlocksChangeListener): () => void {
  blocksChangeListeners.add(listener);

  return () => {
    blocksChangeListeners.delete(listener);
  };
}
