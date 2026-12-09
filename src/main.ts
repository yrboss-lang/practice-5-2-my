import './styles.css';
import { Book } from './task1-types';
import { applyFilters, filterByAuthor, filterByMinYear } from './task3-filters';
import { createBookFromForm } from './task4-integration';
import { filterByTitle, sortBooks } from './task5-utils';
import { BookCatalog } from './task6-classes';
import { Wishlist } from './task7-wishlist';
import { createBook as createServerBook, deleteBook, fetchBooks } from './api';
import { initApp } from './loading';
import type { AsyncState, BookSource } from './loading';
import { createTemporaryMessage } from './temporary-message';

let state: AsyncState<Book[]> = { status: 'loading' };
let errorMessage = '';
let saving = false;

// ИСХОДНОЕ СОСТОЯНИЕ
let catalog = new BookCatalog('main');
let wishlist = new Wishlist();
// Избранное остаётся локальным состоянием интерфейса.
const savedWishlist = localStorage.getItem('wishlist');
if (savedWishlist) {
  wishlist = new Wishlist(JSON.parse(savedWishlist));
}

function saveWishlist() {
  localStorage.setItem('wishlist', JSON.stringify(wishlist.getFavoriteIds()));
}

// DOM-элементы
const bookList = document.querySelector('#bookList') as HTMLDivElement;
const wishlistContainer = document.querySelector('#wishlistContainer') as HTMLDivElement;
const form = document.querySelector('#bookForm') as HTMLFormElement;
const filterBtn = document.querySelector('#applyFilters') as HTMLButtonElement;
const authorInput = document.querySelector('#filterAuthor') as HTMLInputElement;
const yearInput = document.querySelector('#filterYear') as HTMLInputElement;
const errorElement = document.querySelector('#errorMessage') as HTMLDivElement;
const searchInput = document.querySelector('#searchInput') as HTMLInputElement;
const sortBySelect = document.querySelector('#sortBy') as HTMLSelectElement;

// Управление временным сообщением отделено от DOM.
const temporaryError = createTemporaryMessage(3000, text => {
  errorMessage = text;
  render();
});

// СОЗДАНИЕ КАРТОЧКИ
function createBookCard(book: Book): HTMLDivElement {
  const card = document.createElement('div');
  card.className = 'book-card';
  const titleEl = document.createElement('h3');
  titleEl.textContent = `${book.title} — ${book.authors.join(', ')}${book.year ? `, ${book.year}` : ''}`;
  card.append(titleEl);
  if (book.rating !== undefined) {
    const ratingEl = document.createElement('p');
    ratingEl.textContent = `Рейтинг: ${book.rating}`;
    card.append(ratingEl);
  }
  const deleteBtn = document.createElement('button');
  deleteBtn.textContent = 'Удалить';
  deleteBtn.addEventListener('click', async () => {
    if (state.status !== 'success') return;
    const currentBooks = state.data;
    await updateBooks(async () => {
      await deleteBook(book.id);
      return currentBooks.filter(item => item.id !== book.id);
    });
  });
  card.append(deleteBtn);
  const favBtn = document.createElement('button');
  favBtn.textContent = wishlist.has(book.id) ? '❤️ В избранном' : '🤍 В избранное';
  favBtn.addEventListener('click', () => {
    wishlist.toggle(book.id);
    saveWishlist();
    render();
  });
  card.append(favBtn);
  deleteBtn.disabled = saving;
  favBtn.disabled = saving;
  return card;
}

// ОТРИСОВКА
function renderBooks(books: Book[]) {
  bookList.innerHTML = '';
  if (books.length === 0) {
    bookList.textContent = 'Книги не найдены. Попробуйте изменить фильтры.';
    return;
  }
  books.forEach(book => {
    bookList.append(createBookCard(book));
  });
}

function renderWishlist() {
  wishlistContainer.innerHTML = '';
  const favBooks = wishlist.getFavorites(catalog);
  if (favBooks.length === 0) {
    wishlistContainer.textContent = 'Пока ничего не добавлено';
    return;
  }
  favBooks.forEach(book => {
    wishlistContainer.append(createBookCard(book));
  });
}

function updateView() {
  const filters: ((book: Book) => boolean)[] = [];
  if (authorInput.value.trim()) filters.push(filterByAuthor(authorInput.value.trim()));
  if (yearInput.value) filters.push(filterByMinYear(parseInt(yearInput.value, 10)));
  if (searchInput.value.trim()) filters.push(filterByTitle(searchInput.value.trim()));
  if (state.status !== 'success') return;
  const allBooks = state.data;
  const filtered = applyFilters(allBooks, filters);
  const sorted = sortBooks(filtered, sortBySelect.value as 'year' | 'rating');
  renderBooks(sorted);
  renderWishlist();
}

function render() {
  errorElement.textContent = errorMessage;
  bookList.innerHTML = '';
  wishlistContainer.innerHTML = '';
  switch (state.status) {
    case 'idle':
      break;
    case 'loading':
      bookList.textContent = 'Загрузка данных...';
      break;
    case 'success':
      catalog = new BookCatalog('main', state.data);
      updateView();
      break;
    case 'error': {
      const message = document.createElement('div');
      message.className = 'load-error';
      message.textContent = state.message;
      const retryBtn = document.createElement('button');
      retryBtn.textContent = 'Повторить попытку';
      retryBtn.addEventListener('click', reload);
      message.append(document.createElement('br'), retryBtn);
      bookList.append(message);
      break;
    }
  }
}

function publish(next: AsyncState<Book[]>) {
  state = next;
  if (next.status === 'success') catalog = new BookCatalog('main', next.data);
  render();
}

async function updateBooks(change: () => Promise<Book[]>): Promise<boolean> {
  saving = true;
  const buttons = document.querySelectorAll<HTMLButtonElement>('#bookForm button, .book-card button');
  buttons.forEach(button => button.disabled = true);
  try {
    const books = await change();
    state = { status: 'success', data: books };
    render();
    return true;
  } catch (error) {
    temporaryError.show(error);
    return false;
  } finally {
    saving = false;
    document.querySelectorAll<HTMLButtonElement>('#bookForm button, .book-card button')
      .forEach(button => button.disabled = false);
  }
}

const memorySource: BookSource = {
  async load() {
    return [{ id: 'local-1', title: 'Солярис', authors: ['Станислав Лем'] }];
  },
};
const httpSource: BookSource = { load: fetchBooks };
const source: BookSource = httpSource;
const reload = () => initApp(source, publish);

// Первичная отрисовка
void reload();

// ОБРАБОТЧИК ФОРМЫ
form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (state.status !== 'success' || saving) return;
  temporaryError.clear();
  try {
    const formData = new FormData(form);
    const newBook = createBookFromForm(formData);
    const currentBooks = state.data;
    if (await updateBooks(async () => [...currentBooks, await createServerBook(newBook)])) form.reset();
  } catch (error) {
    if (error instanceof Error) {
      // Ошибка валидации формы не является временной.
      errorMessage = error.message;
      render();
    }
  }
});

// ФИЛЬТРЫ И СОРТИРОВКА
filterBtn.addEventListener('click', render);
searchInput.addEventListener('input', render);
sortBySelect.addEventListener('change', render);
