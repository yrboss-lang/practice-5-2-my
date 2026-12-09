import { afterEach, describe, expect, it, vi } from 'vitest';
import { initApp } from '../src/loading';
import type { AsyncState, BookSource } from '../src/loading';
import type { Book } from '../src/task1-types';
import { createTemporaryMessage } from '../src/temporary-message';

const book: Book = { id: 'b-1', title: 'Дюна', authors: ['Фрэнк Герберт'] };

describe('Асинхронная загрузка', () => {
  // Образец: проверка результата и взаимодействия с зависимостью.
  it('при успешной загрузке обращается к источнику один раз', async () => {
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = { load: vi.fn(async () => [book]) };

    await initApp(source, state => states.push(state));

    expect(source.load).toHaveBeenCalledTimes(1);
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });

  // Задание 1: проверка сбоя, отсутствия авто-повтора и ручного перезапуска.
  it('не повторяет запрос автоматически при сбое и позволяет перезапустить', async () => {
    const states: AsyncState<Book[]>[] = [];
    
    const load = vi.fn<() => Promise<Book[]>>()
      .mockRejectedValueOnce(new Error('Источник недоступен'))
      .mockResolvedValueOnce([book]);
      
    const source: BookSource = { load };

    // Первый запуск (ошибка)
    await expect(initApp(source, s => states.push(s))).resolves.toBeUndefined();
    expect(load).toHaveBeenCalledTimes(1);

    // Второй запуск (успех)
    await initApp(source, s => states.push(s));
    expect(load).toHaveBeenCalledTimes(2);

    // Проверяем всю последовательность состояний
    expect(states).toEqual([
      { status: 'loading' },
      { status: 'error', message: 'Сбой сети. Не удалось загрузить книги.' },
      { status: 'loading' },
      { status: 'success', data: [book] },
    ]);
  });
});

describe('Временное сообщение', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Образец: синхронный обработчик таймера, виртуальное время.
  it('показывает сообщение сразу и очищает его через заданный интервал', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, text => texts.push(text));

    message.show(new Error('Ошибка A'));
    expect(texts).toEqual(['Ошибка A']);

    vi.advanceTimersByTime(1000);
    expect(texts).toEqual(['Ошибка A', '']);
  });

  // T2: Граница времени
  it('очищает сообщение строго по истечении интервала (T2)', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, t => texts.push(t));

    message.show(new Error('A'));
    
    vi.advanceTimersByTime(999);
    expect(texts).toEqual(['A']); // Сообщение еще висит

    vi.advanceTimersByTime(1);
    expect(texts).toEqual(['A', '']); // Сообщение очистилось
  });

  // T3: Повторный показ
  it('обновляет интервал при повторном показе (T3)', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, t => texts.push(t));

    message.show(new Error('A'));
    vi.advanceTimersByTime(500); // Прошло 500 мс

    message.show(new Error('B')); // Показываем новое сообщение
    vi.advanceTimersByTime(500); // Прошло еще 500 мс (итого 1000 от первого, но 500 от второго)
    
    expect(texts).toEqual(['A', 'B']); // 'B' все еще должно висеть

    vi.advanceTimersByTime(500); // Еще 500 мс (итого 1000 от 'B')
    expect(texts).toEqual(['A', 'B', '']); // Теперь очистилось
  });

  // T4: Неизвестная ошибка
  it('публикует "Неизвестная ошибка" для не-Error (T4)', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, t => texts.push(t));

    message.show('просто строка');
    expect(texts).toEqual(['Неизвестная ошибка']);
  });

  // T5: Ручная очистка
  it('отменяет запланированную очистку при ручном вызове clear (T5)', () => {
    vi.useFakeTimers();
    const texts: string[] = [];
    const message = createTemporaryMessage(1000, t => texts.push(t));

    message.show(new Error('A'));
    message.clear(); 
    expect(texts).toEqual(['A', '']);

    // Прокручиваем время вперед. Старый таймер не должен сработать.
    vi.advanceTimersByTime(1000);
    expect(texts).toEqual(['A', '']); 
  });
});