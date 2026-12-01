import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { Provider } from "react-redux"
import { ThemeProvider } from "next-themes"
import App from "./App"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import { store } from "@/store"
import "./index.css"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <Provider store={store}>
        <BrowserRouter>
          <TooltipProvider>
            <App />
            <Toaster richColors />
          </TooltipProvider>
        </BrowserRouter>
      </Provider>
    </ThemeProvider>
  </StrictMode>,
)
