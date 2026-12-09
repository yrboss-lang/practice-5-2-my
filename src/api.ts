import { Book } from './task1-types';

//export const API_URL = 'https://6afd8a922a9c141d36b8a7a2.mockapi.io/api/v1/book';
export const API_URL = 'https://6afc6be5892984c4494b9261.mockapi.io/api/books';
export interface BookDTO {
  id: string;
  title: string;
  author: string;
  year?: number;
  rating?: number;
}

type CreateBookDTO = Omit<BookDTO, 'id'>;

export function mapBookFromDTO(dto: BookDTO): Book {
  return {
    id: dto.id,
    title: dto.title,
    authors: [dto.author],
    year: dto.year,
    rating: dto.rating,
  };
}

export function parseBookList(raw: unknown): Book[] {
  if (!Array.isArray(raw)) {
    throw new Error('Некорректные данные: books');
  }

  const books: Book[] = [];

  for (let i = 0; i < raw.length; i += 1) {
    const item: unknown = raw[i];
    const path = `books[${i}]`;

    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      throw new Error(`Некорректные данные: ${path}`);
    }

    const dto = item as Record<string, unknown>;

    if (typeof dto.id !== 'string') {
      throw new Error(`Некорректные данные: ${path}.id`);
    }
    if (typeof dto.title !== 'string') {
      throw new Error(`Некорректные данные: ${path}.title`);
    }
    if (typeof dto.author !== 'string') {
      throw new Error(`Некорректные данные: ${path}.author`);
    }
    if (dto.year !== undefined && typeof dto.year !== 'number') {
      throw new Error(`Некорректные данные: ${path}.year`);
    }
    if (dto.rating !== undefined && typeof dto.rating !== 'number') {
      throw new Error(`Некорректные данные: ${path}.rating`);
    }

    books.push(mapBookFromDTO(dto as unknown as BookDTO));
  }

  return books;
}

export function mapBookToDTO(book: Book): CreateBookDTO {
  return {
    title: book.title,
    author: book.authors.join(', '),
    year: book.year,
    rating: book.rating,
  };
}

async function ensureOk(response: Response): Promise<void> {
  if (!response.ok) {
    throw new Error(`Ошибка API: ${response.status} ${response.statusText}`);
  }
}

export async function fetchBooks(): Promise<Book[]> {
  const response = await fetch(API_URL);
  await ensureOk(response);
  const raw: unknown = await response.json();
  return parseBookList(raw);
}

export async function createBook(book: Book): Promise<Book> {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(mapBookToDTO(book)),
  });
  await ensureOk(response);
  const createdBook: BookDTO = await response.json();
  return mapBookFromDTO(createdBook);
}

export async function deleteBook(id: string): Promise<void> {
  const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await ensureOk(response);
}
