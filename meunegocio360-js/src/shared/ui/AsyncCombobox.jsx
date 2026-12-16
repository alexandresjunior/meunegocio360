import { useId, useState } from 'react'
import { Button, Form } from 'react-bootstrap'

export function AsyncCombobox({
  value,
  onChange,
  onSelect,
  options,
  expanded,
  onExpandedChange,
  loading = false,
  debouncing = false,
  error = false,
  onRetry,
  invalid = false,
  disabled = false,
  label,
  listLabel,
  emptyMessage,
  errorId,
  inputRef,
}) {
  const generatedId = useId()
  const inputId = `${generatedId}-input`
  const listboxId = `${generatedId}-listbox`
  const [activeIndex, setActiveIndex] = useState(-1)
  const normalizedQuery = value.trim()
  const searching = expanded && normalizedQuery.length >= 2
  const activeOption = options[activeIndex]

  const changeExpanded = (nextExpanded) => {
    onExpandedChange(nextExpanded)
    if (!nextExpanded) {
      setActiveIndex(-1)
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      changeExpanded(true)
      setActiveIndex((current) =>
        options.length === 0
          ? -1
          : current < options.length - 1
            ? current + 1
            : 0,
      )
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((current) =>
        options.length === 0
          ? -1
          : current > 0
            ? current - 1
            : options.length - 1,
      )
    } else if (event.key === 'Enter' && activeOption) {
      event.preventDefault()
      onSelect(activeOption.value)
      changeExpanded(false)
    } else if (event.key === 'Escape') {
      changeExpanded(false)
    }
  }

  return (
    <Form.Group
      className="position-relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          changeExpanded(false)
        }
      }}
    >
      <Form.Label htmlFor={inputId}>{label}</Form.Label>
      <Form.Control
        id={inputId}
        ref={inputRef}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={searching}
        aria-controls={searching ? listboxId : undefined}
        aria-activedescendant={
          activeOption && !debouncing && !loading && !error
            ? `${listboxId}-option-${activeIndex}`
            : undefined
        }
        aria-haspopup="listbox"
        aria-invalid={invalid}
        aria-describedby={invalid ? errorId : undefined}
        autoComplete="off"
        value={value}
        disabled={disabled}
        isInvalid={invalid}
        onFocus={() => changeExpanded(true)}
        onChange={(event) => {
          onChange(event.target.value)
          changeExpanded(true)
          setActiveIndex(-1)
        }}
        onKeyDown={handleKeyDown}
      />

      <div className="visually-hidden" role="status" aria-live="polite">
        {debouncing || loading ? 'Buscando...' : ''}
      </div>

      {searching && (
        <div className="async-combobox-popup position-absolute top-100 start-0 w-100 shadow">
          <div
            id={listboxId}
            className="list-group async-combobox-list"
            role="listbox"
            aria-label={listLabel}
          >
            {!debouncing &&
              !loading &&
              !error &&
              options.map((option, index) => (
                <div
                  id={`${listboxId}-option-${index}`}
                  key={option.id}
                  className={`list-group-item list-group-item-action${
                    activeIndex === index ? ' active' : ''
                  }`}
                  role="option"
                  aria-selected={activeIndex === index}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => {
                    onSelect(option.value)
                    changeExpanded(false)
                  }}
                >
                  <span className="d-block fw-semibold">{option.label}</span>
                  {option.description && (
                    <span className="small">{option.description}</span>
                  )}
                </div>
              ))}
          </div>
          {(debouncing || loading) && (
            <div className="list-group-item">Buscando...</div>
          )}
          {error && (
            <div className="list-group-item" role="alert">
              Erro ao buscar.
              <Button
                type="button"
                variant="link"
                className="p-0 ms-2"
                onMouseDown={(event) => event.preventDefault()}
                onClick={onRetry}
              >
                Tentar novamente
              </Button>
            </div>
          )}
          {!debouncing && !loading && !error && options.length === 0 && (
            <div className="list-group-item" role="status" aria-live="polite">
              {emptyMessage}
            </div>
          )}
        </div>
      )}
    </Form.Group>
  )
}
