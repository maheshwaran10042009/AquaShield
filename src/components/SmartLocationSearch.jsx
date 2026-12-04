import { useEffect, useRef, useState } from 'react'
import { MapPin, Search, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { locations } from '../data/locationData'

export default function SmartLocationSearch() {
  const [query, setQuery] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const searchRef = useRef(null)
  const navigate = useNavigate()
  const queryText = query.trim().toLocaleLowerCase()
  const matchingLocations = locations.filter((location) =>
    `${location.name} ${location.floor} ${location.sensorId}`
      .toLocaleLowerCase().includes(queryText),
  )
  const relatedLocations = matchingLocations.flatMap((location) =>
    (location.suggestedLocationIds || [])
      .map((suggestedId) => locations.find((suggested) => suggested.id === suggestedId))
      .filter(Boolean),
  )
  const matches = [...new Map([...matchingLocations, ...relatedLocations].map((location) => [location.id, location])).values()]

  useEffect(() => {
    function closeOnOutsideClick(event) {
      if (!searchRef.current?.contains(event.target)) {
        setIsOpen(false)
        setActiveIndex(-1)
      }
    }

    document.addEventListener('pointerdown', closeOnOutsideClick)
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick)
  }, [])

  function chooseLocation(location) {
    setQuery('')
    setIsOpen(false)
    setActiveIndex(-1)
    navigate(`/locations/${location.id}`)
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      setIsOpen(false)
      setActiveIndex(-1)
      return
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      setIsOpen(true)
      if (matches.length) {
        setActiveIndex((current) => event.key === 'ArrowDown'
          ? (current + 1) % matches.length
          : (current <= 0 ? matches.length - 1 : current - 1))
      }
      return
    }

    if (event.key === 'Enter' && isOpen && matches.length) {
      event.preventDefault()
      chooseLocation(matches[activeIndex >= 0 ? activeIndex : 0])
    }
  }

  return (
    <div className={`location-search${isOpen ? ' is-open' : ''}`} ref={searchRef}>
      <div className="location-search-field">
        <Search size={18} aria-hidden="true" />
        <input
          type="search"
          role="combobox"
          aria-label="Search locations"
          aria-autocomplete="list"
          aria-expanded={isOpen}
          aria-controls="location-suggestions"
          aria-activedescendant={activeIndex >= 0 ? `location-option-${matches[activeIndex]?.id}` : undefined}
          placeholder="Search locations..."
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value)
            setActiveIndex(-1)
            setIsOpen(true)
          }}
          onKeyDown={handleKeyDown}
        />
        {query && (
          <button
            type="button"
            className="search-clear"
            aria-label="Clear search"
            onClick={() => {
              setQuery('')
              setActiveIndex(-1)
              setIsOpen(true)
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>
      {isOpen && (
        <div className="location-suggestions" id="location-suggestions" role="listbox" aria-label="Location suggestions">
          <div className="suggestions-heading">{query ? 'MATCHING LOCATIONS' : 'SUGGESTED LOCATIONS'}</div>
          {matches.length ? matches.map((location, index) => (
            <button
              type="button"
              role="option"
              aria-selected={activeIndex === index}
              id={`location-option-${location.id}`}
              className={`location-option${activeIndex === index ? ' highlighted' : ''}`}
              key={location.id}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => chooseLocation(location)}
            >
              <span className="suggestion-icon"><MapPin size={17} /></span>
              <span className="suggestion-copy"><strong>{location.name}</strong><small>{location.floor}</small></span>
              <span className={`suggestion-status ${location.status.toLowerCase()}`}>{location.status}</span>
            </button>
          )) : (
            <div className="no-location-results"><MapPin size={18} /><span>No matching locations found.</span></div>
          )}
          <div className="suggestions-hint"><kbd>↑</kbd><kbd>↓</kbd> to navigate <kbd>Enter</kbd> to select</div>
        </div>
      )}
    </div>
  )
}
