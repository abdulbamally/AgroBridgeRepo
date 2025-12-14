// Agro-themed placeholder image component
export function AgroPlaceholder({ className = "", ...props }: React.SVGProps<SVGSVGElement>) {
    return (
        <svg
            viewBox="0 0 400 300"
            className={className}
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            {...props}
        >
            {/* Sky gradient */}
            <defs>
                <linearGradient id="skyGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#87CEEB" />
                    <stop offset="100%" stopColor="#E0F6FF" />
                </linearGradient>
                <linearGradient id="groundGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#8B7355" />
                    <stop offset="100%" stopColor="#A0826D" />
                </linearGradient>
                <linearGradient id="plantGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#4CAF50" />
                    <stop offset="100%" stopColor="#2E7D32" />
                </linearGradient>
            </defs>

            {/* Sky */}
            <rect width="400" height="200" fill="url(#skyGradient)" />

            {/* Sun */}
            <circle cx="320" cy="60" r="35" fill="#FFD700" opacity="0.9" />

            {/* Ground */}
            <rect y="200" width="400" height="100" fill="url(#groundGradient)" />

            {/* Plants/Vegetables */}
            {/* Left plant */}
            <ellipse cx="100" cy="180" rx="25" ry="40" fill="url(#plantGradient)" />
            <ellipse cx="85" cy="160" rx="20" ry="30" fill="#66BB6A" />
            <ellipse cx="115" cy="160" rx="20" ry="30" fill="#66BB6A" />

            {/* Center plant */}
            <ellipse cx="200" cy="190" rx="30" ry="45" fill="url(#plantGradient)" />
            <ellipse cx="180" cy="170" rx="25" ry="35" fill="#66BB6A" />
            <ellipse cx="220" cy="170" rx="25" ry="35" fill="#66BB6A" />
            <ellipse cx="200" cy="150" rx="20" ry="30" fill="#81C784" />

            {/* Right plant */}
            <ellipse cx="300" cy="185" rx="28" ry="42" fill="url(#plantGradient)" />
            <ellipse cx="285" cy="165" rx="22" ry="32" fill="#66BB6A" />
            <ellipse cx="315" cy="165" rx="22" ry="32" fill="#66BB6A" />

            {/* Small decorative elements - seeds/grains */}
            <circle cx="150" cy="220" r="3" fill="#8B4513" />
            <circle cx="250" cy="230" r="3" fill="#8B4513" />
            <circle cx="180" cy="240" r="2" fill="#8B4513" />
            <circle cx="320" cy="220" r="3" fill="#8B4513" />

            {/* Text overlay area (optional) */}
            <text
                x="200"
                y="140"
                textAnchor="middle"
                fill="#2E7D32"
                fontSize="24"
                fontWeight="bold"
                opacity="0.3"
                fontFamily="Arial, sans-serif"
            >
                AGRO
            </text>
        </svg>
    );
}

// Base64 encoded version for use in img src
export const AGRO_PLACEHOLDER_BASE64 =
    "data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgNDAwIDMwMCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KICA8ZGVmcz4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0ic2t5R3JhZGllbnQiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMCUiIHkyPSIxMDAlIj4KICAgICAgPHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzg3Q0VFQiIgLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjRTBGOUZGIiAvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0iZ3JvdW5kR3JhZGllbnQiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMCUiIHkyPSIxMDAlIj4KICAgICAgPHN0b3Agb2Zmc2V0PSIwJSIgc3RvcC1jb2xvcj0iIzhCNzM1NSIgLz4KICAgICAgPHN0b3Agb2Zmc2V0PSIxMDAlIiBzdG9wLWNvbG9yPSIjQTA4MjZEIiAvPgogICAgPC9saW5lYXJHcmFkaWVudD4KICAgIDxsaW5lYXJHcmFkaWVudCBpZD0icGxhbnRHcmFkaWVudCIgeDE9IjAlIiB5MT0iMCUiIHgyPSIwJSIgeTI9IjEwMCUiPgogICAgICA8c3RvcCBvZmZzZXQ9IjAlIiBzdG9wLWNvbG9yPSIjNENBRjUwIiAvPgogICAgICA8c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiMyRTdEMzIiIC8+CiAgICA8L2xpbmVhckdyYWRpZW50PgogIDwvZGVmcz4KICA8cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIwMCIgZmlsbD0idXJsKCNza3lHcmFkaWVudCkiIC8+CiAgPGNpcmNsZSBjeD0iMzIwIiBjeT0iNjAiIHI9IjM1IiBmaWxsPSIjRkZEOEEwIiBvcGFjaXR5PSIwLjkiIC8+CiAgPHJlY3QgeT0iMjAwIiB3aWR0aD0iNDAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0idXJsKCNncm91bmRHcmFkaWVudCkiIC8+CiAgPGVsbGlwc2UgY3g9IjEwMCIgY3k9IjE4MCIgcng9IjI1IiByeT0iNDAiIGZpbGw9InVybCgjcGxhbnRHcmFkaWVudCkiIC8+CiAgPGVsbGlwc2UgY3g9Ijg1IiBjeT0iMTYwIiByeD0iMjAiIHJ5PSIzMCIgZmlsbD0iIzY2QkI2QSIgLz4KICA8ZWxsaXBzZSBjeD0iMTE1IiBjeT0iMTYwIiByeD0iMjAiIHJ5PSIzMCIgZmlsbD0iIzY2QkI2QSIgLz4KICA8ZWxsaXBzZSBjeD0iMjAwIiBjeT0iMTkwIiByeD0iMzAiIHJ5PSI0NSIgZmlsbD0idXJsKCNwbGFudEdyYWRpZW50KSIgLz4KICA8ZWxsaXBzZSBjeD0iMTgwIiBjeT0iMTcwIiByeD0iMjUiIHJ5PSIzNSIgZmlsbD0iIzY2QkI2QSIgLz4KICA8ZWxsaXBzZSBjeD0iMjIwIiBjeT0iMTcwIiByeD0iMjUiIHJ5PSIzNSIgZmlsbD0iIzY2QkI2QSIgLz4KICA8ZWxsaXBzZSBjeD0iMjAwIiBjeT0iMTUwIiByeD0iMjAiIHJ5PSIzMCIgZmlsbD0iIzgxQzc4NCIgLz4KICA8ZWxsaXBzZSBjeD0iMzAwIiBjeT0iMTg1IiByeD0iMjgiIHJ5PSI0MiIgZmlsbD0idXJsKCNwbGFudEdyYWRpZW50KSIgLz4KICA8ZWxsaXBzZSBjeD0iMjg1IiBjeT0iMTY1IiByeD0iMjIiIHJ5PSIzMiIgZmlsbD0iIzY2QkI2QSIgLz4KICA8ZWxsaXBzZSBjeD0iMzE1IiBjeT0iMTY1IiByeD0iMjIiIHJ5PSIzMiIgZmlsbD0iIzY2QkI2QSIgLz4KICA8Y2lyY2xlIGN4PSIxNTAiIGN5PSIyMjAiIHI9IjMiIGZpbGw9IiM4QjQ1MTMiIC8+CiAgPGNpcmNsZSBjeD0iMjUwIiBjeT0iMjMwIiByPSIzIiBmaWxsPSIjOEI0NTEzIiAvPgogIDxjaXJjbGUgY3g9IjE4MCIgY3k9IjI0MCIgcj0iMiIgZmlsbD0iIzhCNDUxMyIgLz4KICA8Y2lyY2xlIGN4PSIzMjAiIGN5PSIyMjAiIHI9IjMiIGZpbGw9IiM4QjQ1MTMiIC8+Cjwvc3ZnPg==";

