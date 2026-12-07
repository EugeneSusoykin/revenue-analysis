export type CategoryPickerProps = {
  categories: readonly string[]
  category: string | undefined
  onCategoryChange: (category: string | undefined) => void
}

export function CategoryPicker({ categories, category, onCategoryChange }: CategoryPickerProps) {
  return (
    <label className="category-picker">
      Категория
      <select value={category ?? ''} onChange={event => onCategoryChange(event.currentTarget.value || undefined)}>
        <option value="">Весь магазин</option>
        {categories.map(name => <option key={name}>{name}</option>)}
      </select>
    </label>
  )
}
