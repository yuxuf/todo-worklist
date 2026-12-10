interface Props {
  totalItems: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  onPageSizeChange: (pageSize: number) => void
}

export const PAGE_SIZES = [10, 20, 50]

export default function Pagination({
  totalItems,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: Props) {
  if (totalItems === 0) return null

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))

  return (
    <div className="pagination">
      <span className="pagination__total">共 {totalItems} 条</span>
      <label className="pagination__size">
        每页
        <select
          className="control"
          value={pageSize}
          onChange={(e) => onPageSizeChange(Number(e.target.value))}
          aria-label="每页显示条数"
        >
          {PAGE_SIZES.map((size) => (
            <option key={size} value={size}>
              {size} 条
            </option>
          ))}
        </select>
      </label>
      <div className="pagination__nav">
        <button
          className="btn"
          disabled={page === 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="上一页"
        >
          上一页
        </button>
        <span className="pagination__page">
          第 {page} / {totalPages} 页
        </span>
        <button
          className="btn"
          disabled={page === totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="下一页"
        >
          下一页
        </button>
      </div>
    </div>
  )
}
