export interface PageRequest {
  page: number;
  pageSize: number;
}

export interface PageQuery {
  page?: number | undefined;
  pageSize?: number | undefined;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Paginated<T> {
  items: T[];
  pagination: Pagination;
}
