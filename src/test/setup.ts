import '@testing-library/jest-dom/vitest'

// jsdom does not implement pointer capture or scrolling APIs used by Radix UI.
HTMLElement.prototype.hasPointerCapture = () => false
HTMLElement.prototype.releasePointerCapture = () => undefined
HTMLElement.prototype.scrollIntoView = () => undefined
