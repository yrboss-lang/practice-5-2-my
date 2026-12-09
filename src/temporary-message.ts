export interface TemporaryMessage {
  show(error: unknown): void;
  clear(): void;
}

export function createTemporaryMessage(
  clearAfterMs: number,
  publish: (text: string) => void,
): TemporaryMessage {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function cancelTimer(): void {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  }

  return {
    show(error) {
      cancelTimer(); // <-- ДОБАВЛЕНО: отменяем старый таймер перед созданием нового
      publish(error instanceof Error ? error.message : 'Неизвестная ошибка');
      timer = setTimeout(() => {
        timer = undefined;
        publish('');
      }, clearAfterMs);
    },
    clear() {
      cancelTimer();
      publish('');
    },
  };
}