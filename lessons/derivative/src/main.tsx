import 'katex/dist/katex.min.css'
import './style.css'
import { createRoot } from 'react-dom/client'
import { DerivativeLesson } from './derivative/Lesson'

createRoot(document.getElementById('root')!).render(<DerivativeLesson />)
