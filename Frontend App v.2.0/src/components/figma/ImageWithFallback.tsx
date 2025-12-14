import React, { useState } from 'react'
import { AGRO_PLACEHOLDER_BASE64 } from './AgroPlaceholder'

const ERROR_IMG_SRC =
  'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iODgiIGhlaWdodD0iODgiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgc3Ryb2tlPSIjMDAwIiBzdHJva2UtbGluZWpvaW49InJvdW5kIiBvcGFjaXR5PSIuMyIgZmlsbD0ibm9uZSIgc3Ryb2tlLXdpZHRoPSIzLjciPjxyZWN0IHg9IjE2IiB5PSIxNiIgd2lkdGg9IjU2IiBoZWlnaHQ9IjU2IiByeD0iNiIvPjxwYXRoIGQ9Im0xNiA1OCAxNi0xOCAzMiAzMiIvPjxjaXJjbGUgY3g9IjUzIiBjeT0iMzUiIHI9IjciLz48L3N2Zz4KCg=='

export function ImageWithFallback(props: React.ImgHTMLAttributes<HTMLImageElement>) {
  const [didError, setDidError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)

  const handleError = () => {
    setDidError(true)
    setIsLoading(false)
  }

  const handleLoad = () => {
    setIsLoading(false)
  }

  const { src, alt, style, className, ...rest } = props

  // If no src provided or error occurred, show agro placeholder
  if (!src || didError) {
    return (
      <div
        className={`inline-block bg-gradient-to-br from-green-50 to-green-100 text-center align-middle ${className ?? ''}`}
        style={style}
      >
        <div className="flex items-center justify-center w-full h-full">
          <img
            src={AGRO_PLACEHOLDER_BASE64}
            alt={alt || "Agricultural product placeholder"}
            className="w-full h-full object-cover"
            {...rest}
          />
        </div>
      </div>
    )
  }

  return (
    <>
      {isLoading && (
        <div
          className={`inline-block bg-gray-100 animate-pulse ${className ?? ''}`}
          style={style}
        />
      )}
      <img
        src={src}
        alt={alt}
        className={`${className ?? ''} ${isLoading ? 'hidden' : ''}`}
        style={style}
        {...rest}
        onError={handleError}
        onLoad={handleLoad}
      />
    </>
  )
}
