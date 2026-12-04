import { createContext } from 'react'

// Provided by DevToolbar around its tools' own buttons (inside the "Tools"
// dropdown). Tooltip reads InToolMenu and skips itself there, because the
// menu rows already show each tool's name and description.
export const InToolMenu = createContext(false)

// Provided by DevToolbar: the DOM node, next to the Tools button, where
// labelled page actions (see ToolbarAction) render. Null until mounted.
export const ToolbarActionsSlot = createContext(null)
