/**
 * task5-1.test.ts — тесты для практики 5.1 (контракт источника данных + валидация).
 *
 * Конвенция файла
 * ================
 *
 *   ✓ Образец  — готовые тесты, отмеченные комментарием «// ✓ Образец».
 *                Не меняйте их. Это эталон стиля: изучите, как устроены
 *                arrange / act / assert, и повторяйте паттерн в заглушках.
 *
 *   TODO       — заглушки, отмеченные «// TODO: реализуйте».
 *                Тело не дописано, в конце стоит `throw new Error("TODO: ...")`,
 *                поэтому тест красный. Ваша работа:
 *                  1. Прочитать задание в комментарии.
 *                  2. Дописать тело (вместо throw).
 *                  3. Запустить `npm test` — все тесты должны стать зелёными.
 *
 * Пути импорта
 * ============
 * В практике 5.1 появляются два новых файла: `src/loading.ts` (контракт и
 * сценарий) и функция `parseBookList` в `src/api.ts`. Тип `Book` лежит там,
 * где вы его завели в 4.1 (обычно `src/task1-types.ts`). Если у вас `Book`
 * в другом файле — поправьте импорт, остальное трогать не нужно.
 *
 * Запуск
 * ======
 *   npm test                       — все тесты
 *   npm test -- task5-1            — только этот файл
 */

import { describe, it, expect } from "vitest";
import { parseBookList } from "../src/api";
import { initApp } from "../src/loading";
import type { BookSource, AsyncState } from "../src/loading";
import type { Book } from "../src/task1-types";

// ---------------------------------------------------------------------------
// Фикстуры: одна корректная запись в формате сервера (DTO) и в формате приложения (Book).
// Если поля вашей BookDTO/Book отличаются (например, нет rating) — адаптируйте.
// ---------------------------------------------------------------------------

const validDto = {
  id: "b-101",
  title: "Солярис",
  author: "Станислав Лем",
  year: 1961,
  rating: 5,
};

const validBook: Book = {
  id: "b-101",
  title: "Солярис",
  authors: ["Станислав Лем"],
  year: 1961,
  rating: 5,
};

// ===========================================================================
// 1. parseBookList — маппинг и валидация неизвестного ответа сервера
// ===========================================================================

describe("parseBookList — маппинг и валидация", () => {

  it("маппит одну корректную запись в Book", () => {
    // ✓ Образец.
    // Валидный DTO превращается в валидный Book, поля сохраняются.
    const result = parseBookList([validDto]);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe("b-101");
    expect(result[0].title).toBe("Солярис");
    expect(result[0].authors).toEqual(["Станислав Лем"]);
  });

  it("бросает books[i].field для повреждённой записи", () => {
    // ✓ Образец.
    // При первой невалидной записи parseBookList выбрасывает Error,
    // message которого — путь к повреждённому полю: "books[1].author".
    const damaged: unknown[] = [
      validDto,
      { ...validDto, id: "b-102", author: null },
    ];

    expect(() => parseBookList(damaged)).toThrow("books[1].author");
  });

  it("возвращает пустой массив для пустого ответа", () => {
    // TODO: реализуйте проверку
    //
    // Задание:
    //   parseBookList([]) должен вернуть пустой массив Book[].
    //   Это НЕ ошибка — пустой каталог валиден.
    //
    // Подсказка:
    expect(parseBookList([])).toEqual([]);
  });

  it("бросает 'books' если корень не массив", () => {
    // TODO: реализуйте проверку
    //
    // Задание:
    //   Если корень ответа — не массив (например, объект или число),
    //   parseBookList должен выбросить Error с message "books".
    //   Это путь к корневому значению: поле целиком невалидно.
    //
    // Подсказка:
    expect(() => parseBookList({})).toThrow("books");
    expect(() => parseBookList(42)).toThrow("books");
  });
});

// ===========================================================================
// 2. initApp — сценарий загрузки и публикация состояний в AsyncState
// ===========================================================================

describe("initApp — сценарий загрузки", () => {

  it("показывает пустой каталог после успешной загрузки", async () => {
    // ✓ Образец.
    // initApp(source, publish) публикует loading ДО вызова source.load(),
    // а затем success с полученным массивом. Источник абстрактен: он
    // возвращает уже готовые Book[], никакого parseBookList внутри load.
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = { load: async () => [] };

    await initApp(source, (state) => states.push(state));

    expect(states).toEqual([
      { status: "loading" },
      { status: "success", data: [] },
    ]);
  });

  it("показывает один Book после успешной загрузки", async () => {
    // TODO: реализуйте проверку
    //
    // Задание:
    //   Источник возвращает массив из одной книги. Проверьте, что initApp
    //   публикует ровно два состояния: loading, затем success с этой книгой.
    //
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = { load: async () => [validBook] };

    await initApp(source, state => states.push(state));

    expect(states).toEqual([
      { status: "loading" },
      { status: "success", data: [validBook] },
    ]);
  });

  it("публикует error с сообщением 4.1 при отказе источника", async () => {
    // TODO: реализуйте проверку
    //
    // Задание:
    //   Источник выбрасывает ошибку. initApp должен поймать её и опубликовать
    //   состояние error с сообщением "Сбой сети. Не удалось загрузить книги."
    //   (сообщение берётся из правил практики 4.1, НЕ из error.message
    //   источника — пользователь видит стабильный текст).
    //
    const states: AsyncState<Book[]>[] = [];
    const source: BookSource = {
      load: async () => { throw new Error("Источник недоступен"); },
    };

    await initApp(source, state => states.push(state));

    expect(states).toEqual([
      { status: "loading" },
      { status: "error", message: "Сбой сети. Не удалось загрузить книги." },
    ]);
  });

  it("повторный вызов после отказа завершается успехом (сценарий Retry)", async () => {
    // TODO: реализуйте проверку
    //
    // Задание:
    //   Источник отказывает на первой попытке и отвечает на второй.
    //   Смоделируйте сценарий Retry: первый initApp публикует error,
    //   второй (после «нажатия Retry») — success с пустым массивом.
    //
    //   ВАЖНО: initApp не делает retry автоматически — вы просто
    //   вызываете его снова, как это делает обработчик кнопки Retry
    //   в main.ts. Состояния накапливаются в одном массиве states.
    //
    const states: AsyncState<Book[]>[] = [];
    let attempts = 0;
    const source: BookSource = {
      load: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error("Источник недоступен");
        return [];
      },
    };

    await initApp(source, state => states.push(state));
    await initApp(source, state => states.push(state));

    expect(states).toEqual([
      { status: "loading" },
      { status: "error", message: "Сбой сети. Не удалось загрузить книги." },
      { status: "loading" },
      { status: "success", data: [] },
    ]);
  });
});
